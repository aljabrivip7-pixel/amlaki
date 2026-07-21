import Link from 'next/link';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ActionButton } from '@/components/action-button';
import { IconExternal, IconLink } from '@/components/icons';
import {
  LinkingBadge,
  MaintenanceWhatsApp,
  PriorityBadge,
  StatusBadge
} from '@/components/maintenance-ui';
import { PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { MAINTENANCE_STATUS_TRANSITIONS, type MaintenanceStatus } from '@/lib/enums';
import { baisaToOMRString, formatOMR } from '@/lib/money';
import { removeLinkAction } from '@/server/actions/maintenance-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import {
  getMaintenanceRequest,
  getManualLinkOptions
} from '@/server/services/maintenance-service';
import { ManualLinkDialog, type LinkBuilding } from './manual-link';
import { AppointmentForm, AssignForm, CostForm, NoteForm, StatusForm } from './ticket-actions';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return { title: `#${params.id.slice(-6)}` };
}

function toDateTimeLocal(d: Date | null): string {
  if (!d) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function MaintenanceTicketPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { saved?: string; linked?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const r = await getMaintenanceRequest(ctx, params.id);

  const photoUrls: string[] = (() => {
    try {
      const parsed = JSON.parse(r.photoUrls);
      return Array.isArray(parsed) ? parsed.filter((u) => typeof u === 'string') : [];
    } catch {
      return [];
    }
  })();

  const nextStatuses = MAINTENANCE_STATUS_TRANSITIONS[r.status as MaintenanceStatus] ?? [];
  const issueTypeLabel = t(`maintenance.issueTypes.${r.issueType}`);
  const writable = ctx.writable;

  const linkOptions = await getManualLinkOptions(ctx);
  const buildingsForLink: LinkBuilding[] = linkOptions.map((b) => ({
    id: b.id,
    name: b.name,
    units: b.units.map((u) => ({
      id: u.id,
      unitNumber: u.unitNumber,
      activeTenant: u.leases[0]?.tenant
        ? { id: u.leases[0].tenant.id, fullName: u.leases[0].tenant.fullName }
        : null
    }))
  }));

  const dateTimeFmt = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB',
    { dateStyle: 'medium', timeStyle: 'short' }
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('maintenance.ticketTitle', { number: r.ticketNumber })}
        action={
          <Link href="/maintenance" className="btn-secondary no-print">
            {t('maintenance.backToList')}
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={r.status} />
        <PriorityBadge priority={r.priority} />
        <LinkingBadge linkingStatus={r.linkingStatus} />
        <span className="text-sm text-muted">
          {t('maintenance.fields.submittedAt')}: {formatDate(r.submittedAt, locale)}
        </span>
      </div>

      {searchParams.saved ? (
        <div className="banner-green" role="status">
          {t('maintenance.savedNote')}
        </div>
      ) : null}
      {searchParams.linked ? (
        <div className="banner-green" role="status">
          {t('maintenance.linkedNote')}
        </div>
      ) : null}

      {r.linkingStatus !== 'linked' ? (
        <div className="banner-amber" role="status">
          {t('maintenance.linking.warning')}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Reporter */}
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('maintenance.sections.reporter')}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">{t('maintenance.fields.reporterName')}</dt>
            <dd className="font-medium text-ink-900">{r.reporterName}</dd>
            <dt className="text-muted">{t('maintenance.fields.phone')}</dt>
            <dd className="font-medium" dir="ltr">
              {r.reporterPhoneNormalized ?? r.reporterPhoneRaw}
            </dd>
            <dt className="text-muted">{t('maintenance.fields.source')}</dt>
            <dd className="font-medium">{t(`maintenance.sources.${r.source}`)}</dd>
          </dl>
          <div className="no-print mt-4">
            <MaintenanceWhatsApp
              phone={r.reporterPhoneNormalized}
              name={r.reporterName}
              ticketNumber={r.ticketNumber}
              issueTypeLabel={issueTypeLabel}
            />
          </div>
        </section>

        {/* Property */}
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('maintenance.sections.property')}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">{t('maintenance.fields.linkedBuilding')}</dt>
            <dd className="font-medium text-ink-900">
              {r.building ? (
                <Link href={`/buildings/${r.building.id}`} className="text-bronze-600 hover:underline">
                  {r.building.name}
                </Link>
              ) : (
                '—'
              )}
            </dd>
            <dt className="text-muted">{t('maintenance.fields.linkedUnit')}</dt>
            <dd className="font-medium text-ink-900">
              {r.unit ? (
                <Link href={`/units/${r.unit.id}`} className="text-bronze-600 hover:underline">
                  {t('units.unitLabel', { number: r.unit.unitNumber })}
                </Link>
              ) : (
                '—'
              )}
            </dd>
            <dt className="text-muted">{t('maintenance.fields.linkedTenant')}</dt>
            <dd className="font-medium text-ink-900">
              {r.tenant ? (
                <Link href={`/tenants/${r.tenant.id}`} className="text-bronze-600 hover:underline">
                  {r.tenant.fullName}
                </Link>
              ) : (
                '—'
              )}
            </dd>
            <dt className="text-muted">{t('maintenance.fields.submittedBuilding')}</dt>
            <dd className="text-ink-700">{r.submittedBuildingValue}</dd>
            <dt className="text-muted">{t('maintenance.fields.submittedUnit')}</dt>
            <dd className="text-ink-700">{r.submittedUnitValue}</dd>
          </dl>

          {writable ? (
            <details className="no-print mt-4 rounded-control border border-line">
              <summary className="flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm font-semibold text-ink-800">
                <IconLink className="h-4 w-4 text-bronze-500" />
                {t('maintenance.actions.manualLink')}
              </summary>
              <div className="border-t border-line p-3">
                <p className="mb-3 text-xs text-muted">{t('maintenance.manualLink.intro')}</p>
                <ManualLinkDialog
                  id={r.id}
                  buildings={buildingsForLink}
                  current={{ buildingId: r.buildingId, unitId: r.unitId, tenantId: r.tenantId }}
                  submittedBuilding={r.submittedBuildingValue}
                  submittedUnit={r.submittedUnitValue}
                />
                {r.buildingId || r.unitId || r.tenantId ? (
                  <div className="mt-3 border-t border-line pt-3">
                    <ActionButton
                      action={removeLinkAction}
                      fields={{ id: r.id }}
                      label={t('maintenance.actions.removeLink')}
                      confirmText={t('maintenance.actions.removeLinkConfirm')}
                      className="btn-danger !min-h-9 !px-3 !py-1.5 !text-xs"
                    />
                  </div>
                ) : null}
              </div>
            </details>
          ) : null}
        </section>
      </div>

      {/* Issue */}
      <section className="card">
        <h2 className="mb-3 font-semibold text-ink-900">{t('maintenance.sections.issue')}</h2>
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <dt className="text-muted">{t('maintenance.fields.issueType')}</dt>
          <dd className="font-medium text-ink-900">
            {issueTypeLabel}
            {r.issueTypeOriginal && r.issueType === 'OTHER' ? (
              <span className="ms-1 text-xs text-muted">({r.issueTypeOriginal})</span>
            ) : null}
          </dd>
          <dt className="text-muted">{t('maintenance.fields.visitTime')}</dt>
          <dd className="font-medium text-ink-900">{r.preferredVisitTime}</dd>
        </dl>
        {r.issueDescription ? (
          <div className="mt-3">
            <p className="text-xs text-muted">{t('maintenance.fields.issueDescription')}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink-800">{r.issueDescription}</p>
          </div>
        ) : null}
        <div className="mt-3">
          <p className="text-xs text-muted">{t('maintenance.fields.photo')}</p>
          {photoUrls.length > 0 ? (
            <div className="mt-1 space-y-1">
              {photoUrls.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-bronze-600 hover:underline"
                >
                  <IconExternal className="h-4 w-4" />
                  {t('maintenance.photo.open')}
                  {photoUrls.length > 1 ? ` (${i + 1})` : ''}
                </a>
              ))}
              <p className="form-hint">{t('maintenance.photo.driveNote')}</p>
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted">{t('maintenance.photo.none')}</p>
          )}
        </div>
      </section>

      {/* Operations */}
      <section className="card">
        <h2 className="mb-4 font-semibold text-ink-900">{t('maintenance.sections.operations')}</h2>
        <dl className="mb-4 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <dt className="text-muted">{t('maintenance.fields.assignee')}</dt>
          <dd className="font-medium text-ink-900">{r.assigneeName ?? '—'}</dd>
          <dt className="text-muted">{t('maintenance.fields.appointment')}</dt>
          <dd className="font-medium text-ink-900">
            {r.appointmentAt ? dateTimeFmt.format(r.appointmentAt) : '—'}
          </dd>
          <dt className="text-muted">{t('maintenance.fields.cost')}</dt>
          <dd className="font-medium text-ink-900 tabular-nums">
            {r.costBaisa !== null ? formatOMR(r.costBaisa, locale) : '—'}
          </dd>
          <dt className="text-muted">{t('maintenance.fields.costResponsibility')}</dt>
          <dd className="font-medium text-ink-900">
            {r.costResponsibility ? t(`maintenance.costResponsibilities.${r.costResponsibility}`) : '—'}
          </dd>
        </dl>

        {writable ? (
          <div className="no-print grid gap-4 border-t border-line pt-4 md:grid-cols-2">
            <StatusForm id={r.id} options={nextStatuses} />
            <AssignForm id={r.id} current={r.assigneeName} />
            <AppointmentForm id={r.id} current={toDateTimeLocal(r.appointmentAt)} />
            <NoteForm id={r.id} />
            <div className="md:col-span-2">
              <CostForm
                id={r.id}
                currentOMR={r.costBaisa !== null ? baisaToOMRString(r.costBaisa).replace(/,/g, '') : ''}
                currentResponsibility={r.costResponsibility}
              />
            </div>
          </div>
        ) : null}

        {r.internalNotes ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-xs text-muted">{t('maintenance.fields.internalNotes')}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink-800">{r.internalNotes}</p>
          </div>
        ) : null}
        {r.resolutionNotes ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-xs text-muted">{t('maintenance.fields.resolutionNotes')}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink-800">{r.resolutionNotes}</p>
          </div>
        ) : null}
      </section>

      {/* Activity timeline */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink-900">{t('maintenance.sections.activity')}</h2>
        <ol className="card space-y-3">
          {r.activities.map((a) => (
            <ActivityRow key={a.id} activity={a} locale={locale} />
          ))}
        </ol>
      </section>
    </div>
  );
}

async function ActivityRow({
  activity,
  locale
}: {
  activity: { id: string; type: string; params: string; actorUserId: string | null; createdAt: Date };
  locale: string;
}) {
  const t = await getTranslations();
  let p: Record<string, unknown> = {};
  try {
    p = JSON.parse(activity.params) as Record<string, unknown>;
  } catch {
    p = {};
  }
  // Translate status keys inside STATUS_CHANGED descriptions.
  const values: Record<string, string> = {
    assignee: typeof p.assignee === 'string' ? p.assignee : '—',
    from: typeof p.from === 'string' ? t(`maintenance.statuses.${p.from}`) : '—',
    to: typeof p.to === 'string' ? t(`maintenance.statuses.${p.to}`) : '—'
  };
  const dateFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  const description = t(`maintenance.activity.${activity.type}`, values);
  return (
    <li className="flex items-start gap-3">
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-bronze-400" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-800">{description}</p>
        <p className="mt-0.5 text-xs text-muted">
          {dateFmt.format(activity.createdAt)} ·{' '}
          {activity.actorUserId ? '' : t('maintenance.activity.system')}
        </p>
      </div>
    </li>
  );
}
