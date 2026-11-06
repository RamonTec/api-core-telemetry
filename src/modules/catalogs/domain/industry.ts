import {
  ValidationError,
  type ValidationIssue,
} from '../../../shared/domain/validation.error.js';

const SENIAT_CODE_PATTERN = /^[0-9A-Z.-]+$/;

function validateCode(code: string, issues: ValidationIssue[]): string {
  const trimmed = code.trim();
  if (
    trimmed.length < 1 ||
    trimmed.length > 20 ||
    !SENIAT_CODE_PATTERN.test(trimmed)
  ) {
    issues.push({
      path: 'code',
      message:
        'Industry code must be 1-20 characters long and contain only uppercase letters, numbers, dots, and hyphens',
    });
  }
  return trimmed;
}

function validateName(name: string, issues: ValidationIssue[]): string {
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (normalized.length < 2 || normalized.length > 120) {
    issues.push({
      path: 'name',
      message: 'Industry name must be between 2 and 120 characters',
    });
  }
  return normalized;
}

export class Industry {
  private constructor(
    readonly id: string,
    readonly code: string,
    readonly name: string,
    readonly active: boolean,
  ) {}

  static create(props: { id: string; code: string; name: string }): Industry {
    const issues: ValidationIssue[] = [];
    const code = validateCode(props.code, issues);
    const name = validateName(props.name, issues);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    return new Industry(props.id, code, name, true);
  }

  static restore(props: {
    id: string;
    code: string;
    name: string;
    active: boolean;
  }): Industry {
    const issues: ValidationIssue[] = [];
    const code = validateCode(props.code, issues);
    const name = validateName(props.name, issues);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    return new Industry(props.id, code, name, props.active);
  }

  rename(name: string): Industry {
    const issues: ValidationIssue[] = [];
    const normalizedName = validateName(name, issues);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    return new Industry(this.id, this.code, normalizedName, this.active);
  }

  setActive(active: boolean): Industry {
    return new Industry(this.id, this.code, this.name, active);
  }
}
