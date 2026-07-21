# Google Forms → Amlaki Maintenance Integration

This guide connects a Google Form to Amlaki's Maintenance Operations Center so
tenant-submitted maintenance reports appear automatically as tickets.

The flow: tenant fills the Google Form → response lands in the linked Google
Sheet → a Google Apps Script "on form submit" trigger POSTs JSON to Amlaki's
webhook → Amlaki validates, de-duplicates, links the building/unit/tenant, and
creates a ticket.

---

## 1. Webhook endpoint

```
POST {APP_URL}/api/integrations/google-forms/maintenance
```

Local dev example: `http://localhost:3000/api/integrations/google-forms/maintenance`

- Method: **POST** only (GET returns 405).
- Content-Type: **application/json**.
- Server-to-server only — no user login. Authentication is the secret header below.

## 2. Environment variable (server secret)

Set on the Amlaki server (never in the client, never committed):

```
GOOGLE_FORMS_MAINTENANCE_WEBHOOK_SECRET="<long-random-string>"
DEFAULT_COUNTRY_CODE="+968"
```

Generate a secret: `openssl rand -hex 32`.

## 3. Secret header

Every request must include:

```
X-Maintenance-Webhook-Secret: <the same value as GOOGLE_FORMS_MAINTENANCE_WEBHOOK_SECRET>
```

Missing/invalid secret → **401**. The secret is compared in constant time and is
never logged or returned.

## 4. Request payload

```json
{
  "schemaVersion": 1,
  "source": "google_forms",
  "externalSubmissionId": "spreadsheetId:sheetId:rowNumber",
  "submittedAt": "2026-07-20T09:30:00.000Z",
  "reporterName": "أحمد بن سعيد",
  "reporterPhone": "92887766",
  "building": "cm_building_123 | بناية الأمل",
  "unit": "cm_unit_456 | بناية الأمل - وحدة 1",
  "issueType": "سباكة",
  "issueDescription": "تسريب أسفل المغسلة",
  "photoUrls": ["https://drive.google.com/open?id=FILE_ID"],
  "preferredVisitTime": "صباحاً بعد 9",
  "rawAnswers": { "الاسم": ["أحمد بن سعيد"] }
}
```

Success (`201` new, `200` duplicate):

```json
{ "ok": true, "duplicate": false, "ticketId": "…", "ticketNumber": "MNT-2026-000001", "linkingStatus": "linked" }
```

Errors: `400` invalid payload · `401` bad secret · `405` wrong method ·
`413` body too large · `415` non-JSON · `500` server error. No stack traces or
internal details are ever returned.

## 5. Google Form field names (Arabic)

Create the form with exactly these questions:

| Question (Arabic) | Type | Required |
|---|---|---|
| الاسم | Short answer | Yes |
| رقم الهاتف | Short answer | Yes |
| المبنى | **Dropdown** (use options from Amlaki) | Yes |
| رقم الوحدة | **Dropdown** (use options from Amlaki) | Yes |
| نوع المشكلة | Dropdown or Short answer | Yes |
| صورة المشكلة | File upload (image) | Optional |
| الوقت المناسب للزيارة | Short answer / Multiple choice | Yes |
| تفاصيل المشكلة | Paragraph | Optional |

## 6. Recommended question types

- **المبنى / رقم الوحدة**: use **Dropdown** and paste the option values Amlaki
  generates (see §13). These embed the internal id, which makes linking exact.
- **صورة المشكلة**: "File upload" stores a Google Drive link in the Sheet.
- **الوقت المناسب للزيارة**: this is a *preference*, not a confirmed
  appointment. Staff confirm the real appointment inside Amlaki.

## 7. Google Apps Script

In the linked Google Sheet: **Extensions → Apps Script**. Paste the code below.
Store the endpoint + secret in **Project Settings → Script Properties** (keys
`AMLAKI_WEBHOOK_URL` and `AMLAKI_WEBHOOK_SECRET`) — never hardcode the secret.

```javascript
// Script Properties: AMLAKI_WEBHOOK_URL, AMLAKI_WEBHOOK_SECRET
function onFormSubmitToAmlaki(e) {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('AMLAKI_WEBHOOK_URL');
  var secret = props.getProperty('AMLAKI_WEBHOOK_SECRET');
  if (!url || !secret) throw new Error('Missing AMLAKI_WEBHOOK_URL or AMLAKI_WEBHOOK_SECRET');

  // e.namedValues maps each question title to an array of answers.
  var nv = e.namedValues || {};
  function val(name) { return (nv[name] && nv[name][0] ? String(nv[name][0]).trim() : ''); }

  // Stable idempotency id: spreadsheetId : sheetId : row number.
  var sheet = e.range ? e.range.getSheet() : SpreadsheetApp.getActiveSheet();
  var row = e.range ? e.range.getRow() : sheet.getLastRow();
  var externalSubmissionId =
    SpreadsheetApp.getActiveSpreadsheet().getId() + ':' + sheet.getSheetId() + ':' + row;

  var photo = val('صورة المشكلة');
  var payload = {
    schemaVersion: 1,
    source: 'google_forms',
    externalSubmissionId: externalSubmissionId,
    submittedAt: new Date().toISOString(),
    reporterName: val('الاسم'),
    reporterPhone: val('رقم الهاتف'),
    building: val('المبنى'),
    unit: val('رقم الوحدة'),
    issueType: val('نوع المشكلة'),
    issueDescription: val('تفاصيل المشكلة'),
    photoUrls: photo ? [photo] : [],
    preferredVisitTime: val('الوقت المناسب للزيارة'),
    rawAnswers: nv
  };

  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'X-Maintenance-Webhook-Secret': secret },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  var code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    // Throwing makes Apps Script retry and surfaces the failure in the trigger log.
    throw new Error('Amlaki webhook failed: HTTP ' + code + ' ' + res.getContentText());
  }
}
```

## 8. Trigger setup

Apps Script → **Triggers** (clock icon) → **Add Trigger**:

- Function: `onFormSubmitToAmlaki`
- Event source: **From spreadsheet**
- Event type: **On form submit**

Use the **installable** trigger above (not a simple trigger) so `UrlFetchApp`
and Script Properties work. Authorize the script when prompted.

## 9. Testing

**With curl (local):**

```bash
curl -i -X POST http://localhost:3000/api/integrations/google-forms/maintenance \
  -H "Content-Type: application/json" \
  -H "X-Maintenance-Webhook-Secret: <your-secret>" \
  -d '{
    "externalSubmissionId": "test-sheet:0:2",
    "submittedAt": "2026-07-20T09:30:00.000Z",
    "reporterName": "أحمد التجريبي",
    "reporterPhone": "92887766",
    "building": "بناية الصفا",
    "unit": "وحدة 101",
    "issueType": "سباكة",
    "preferredVisitTime": "صباحاً",
    "photoUrls": []
  }'
```

Expect `201` and a `ticketNumber`. Re-run the same command → `200` with
`"duplicate": true` and the **same** ticket number (idempotent).

**In the app:** open **Maintenance** in the sidebar; the ticket appears with its
linking status. The bell counter and the sidebar badge update.

## 10. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `401` | Secret header missing or mismatched. Check Script Property + server env. |
| `400 invalid_payload` | A required field is empty or too long. The response lists offending `fields`. |
| `415` | Content-Type is not `application/json`. |
| Ticket shows **needs_review** | Building/unit couldn't be matched confidently — link it manually on the ticket. |
| Ticket shows **unlinked** and no owner sees it | The building value matched no building at all. Prefer identifier-based options (§13). |
| Trigger not firing | Ensure it's an **installable** "On form submit" trigger and the script is authorized. |

## 11. Duplicate handling

`externalSubmissionId` is unique. A retried Apps Script POST (Google retries on
transient failures) returns the existing ticket without creating a second one —
both at the fast pre-check and via the DB unique constraint (race-safe).

## 12. Photo upload limitations

Google Form file uploads are stored as **Google Drive links**, not public
images. Amlaki stores the https link and shows an **"Open attachment"** action
that opens it in a new tab. Opening may require Google Drive permission; if the
file is private, the viewer must have access, or ask the reporter to share it.
Amlaki never makes private images public and never embeds remote images.

## 13. Identifier-based building & unit options

In Amlaki open **Maintenance → إعدادات نموذج الصيانة** (Maintenance form
settings). It lists copy-ready dropdown values:

```
cm_building_123 | بناية الأمل
cm_unit_456 | بناية الأمل - وحدة 1
```

The token **before** the `|` is the internal id used for exact linking. Paste
these into the form's dropdowns. Plain Arabic names also work as a fallback, but
identifiers guarantee the ticket is attributed to the correct owner and unit.

## 14. Updating Google Form dropdown values safely

- **Never edit the id** before the `|`. Changing it breaks automatic linking.
- When you add a building/unit in Amlaki, re-copy the options and update the form.
- If you rename a building, update the name portion after the `|`; the id keeps
  linking working in the meantime.
- Deleting a building/unit in Amlaki leaves old tickets intact (links become
  empty) — remove the stale option from the form to avoid new mismatches.

---

### Notes on this implementation

- **Multi-owner attribution:** Amlaki is multi-owner. A ticket is attributed to
  the owner of the matched building. Identifier-based options (which embed the
  building id) guarantee correct attribution. A submission whose building can't
  be matched to exactly one building is still stored (as `unlinked`) but is not
  attributed to an owner.
- **Assignment:** v1 has no employee/vendor user accounts, so "assign" records a
  free-text assignee name. The data model can later reference a `User`.
- **Read-only mode:** while a subscription is in its grace period the account is
  read-only; ingestion still records tickets, but staff actions are blocked until
  renewal (enforced server-side).
