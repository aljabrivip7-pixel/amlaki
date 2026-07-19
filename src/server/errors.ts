// Application errors carry a translation key so the UI can show a localized
// message without leaking internals.

export class AppError extends Error {
  constructor(
    public readonly key: string,
    public readonly values?: Record<string, string | number>
  ) {
    super(key);
    this.name = 'AppError';
  }
}

export class ReadOnlyError extends AppError {
  constructor() {
    super('errors.readOnly');
    this.name = 'ReadOnlyError';
  }
}

export class NotFoundError extends AppError {
  constructor() {
    super('errors.notFound');
    this.name = 'NotFoundError';
  }
}

export class PlanLimitError extends AppError {
  constructor(kind: 'buildings' | 'units', limit: number) {
    super(kind === 'buildings' ? 'errors.planLimitBuildings' : 'errors.planLimitUnits', { limit });
    this.name = 'PlanLimitError';
  }
}
