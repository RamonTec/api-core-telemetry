import {
  ValidationError,
  type ValidationIssue,
} from '../../../shared/domain/validation.error.js';

const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/;

function validateVersion(version: string, issues: ValidationIssue[]): string {
  const trimmed = version.trim();
  if (trimmed.length < 1 || trimmed.length > 20) {
    issues.push({
      path: 'version',
      message: 'Version must be between 1 and 20 characters',
    });
  }
  return trimmed;
}

function validateDocumentUrl(url: string, issues: ValidationIssue[]): string {
  if (url.length > 500) {
    issues.push({
      path: 'documentUrl',
      message: 'Document URL must be at most 500 characters',
    });
    return url;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      issues.push({
        path: 'documentUrl',
        message: 'Document URL must use https protocol',
      });
    }
  } catch {
    issues.push({
      path: 'documentUrl',
      message: 'Document URL must be a valid absolute URL',
    });
  }

  return url;
}

function validateContentHash(hash: string, issues: ValidationIssue[]): string {
  if (!SHA256_HEX_PATTERN.test(hash)) {
    issues.push({
      path: 'contentHash',
      message:
        'Content hash must be a 64-character lowercase hexadecimal SHA-256 hash',
    });
  }
  return hash;
}

export class TermsVersion {
  private constructor(
    readonly id: string,
    readonly version: string,
    readonly documentUrl: string,
    readonly contentHash: string,
    readonly publishedAt: Date,
  ) {}

  static publish(props: {
    id: string;
    version: string;
    documentUrl: string;
    contentHash: string;
    publishedAt: Date;
  }): TermsVersion {
    const issues: ValidationIssue[] = [];
    const version = validateVersion(props.version, issues);
    const documentUrl = validateDocumentUrl(props.documentUrl, issues);
    const contentHash = validateContentHash(props.contentHash, issues);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    return new TermsVersion(
      props.id,
      version,
      documentUrl,
      contentHash,
      new Date(props.publishedAt.getTime()),
    );
  }

  static restore(props: {
    id: string;
    version: string;
    documentUrl: string;
    contentHash: string;
    publishedAt: Date;
  }): TermsVersion {
    const issues: ValidationIssue[] = [];
    const version = validateVersion(props.version, issues);
    const documentUrl = validateDocumentUrl(props.documentUrl, issues);
    const contentHash = validateContentHash(props.contentHash, issues);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    return new TermsVersion(
      props.id,
      version,
      documentUrl,
      contentHash,
      new Date(props.publishedAt.getTime()),
    );
  }
}
