/**
 * Matches a form field's accessible label exactly, but tolerates an optional trailing
 * "required" asterisk (e.g. dev's MUI build renders required fields as "Name *" where QA's
 * renders plain "Name" — confirmed live, same field, cosmetic required-marker difference only).
 */
export function requiredLabel(label: string): RegExp {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}\\s*\\*?$`);
}
