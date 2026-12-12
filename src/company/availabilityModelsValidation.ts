import { ProviderName } from '../common/provider';
import { isFiniteNumber, isRecord, isString } from '../common/validationHelpers';
import { AVAILABILITY_MODEL_LIMITS, type AvailabilityModelInput } from './availabilityModels';

const PROVIDERS = new Set<string>(Object.values(ProviderName));
const STEP_KINDS = new Set<string>(['resource', 'redundancyGroup', 'external']);

const textError = (where: string, value: unknown, max: number, required: boolean): string | undefined => {
  if (value === undefined && !required) return undefined;
  if (!isString(value)) return `${where} must be a non-empty string.`;
  if (value.length > max) return `${where} must be at most ${max} characters.`;
  return undefined;
};

const memberErrors = (where: string, value: unknown): string[] => {
  if (!isRecord(value)) return [`${where} must be an object.`];
  const errors: string[] = [];
  if (!isString(value.providerName) || !PROVIDERS.has(value.providerName)) errors.push(`${where}.providerName is not a known provider.`);
  if (!isString(value.scopeId)) errors.push(`${where}.scopeId must be a non-empty string.`);
  if (!isString(value.resourceId)) errors.push(`${where}.resourceId must be a non-empty string.`);
  const label = textError(`${where}.label`, value.label, AVAILABILITY_MODEL_LIMITS.nameLength, false);
  if (label) errors.push(label);
  return errors;
};

const stepErrors = (where: string, value: unknown): string[] => {
  if (!isRecord(value)) return [`${where} must be an object.`];
  if (!isString(value.kind) || !STEP_KINDS.has(value.kind)) return [`${where}.kind must be resource, redundancyGroup or external.`];
  const errors: string[] = [];
  if (!isString(value.stepId)) errors.push(`${where}.stepId must be a non-empty string.`);
  if (value.kind === 'resource') {
    errors.push(...memberErrors(`${where}.member`, value.member));
  } else if (value.kind === 'redundancyGroup') {
    const name = textError(`${where}.name`, value.name, AVAILABILITY_MODEL_LIMITS.nameLength, true);
    if (name) errors.push(name);
    if (value.basis !== 'native' && value.basis !== 'stated') errors.push(`${where}.basis must be native or stated.`);
    if (value.basis === 'native' && !isString(value.redundancySetId)) errors.push(`${where}.redundancySetId is required for a native group.`);
    if (value.basis === 'stated' && value.redundancySetId !== undefined && !isString(value.redundancySetId)) {
      errors.push(`${where}.redundancySetId must be a non-empty string.`);
    }
    if (!Array.isArray(value.members) || value.members.length < 2 || value.members.length > AVAILABILITY_MODEL_LIMITS.membersPerGroup) {
      errors.push(`${where}.members must list 2 to ${AVAILABILITY_MODEL_LIMITS.membersPerGroup} resources.`);
    } else {
      value.members.forEach((member, index) => errors.push(...memberErrors(`${where}.members[${index}]`, member)));
      // A resource counted twice would overstate the group's availability.
      const keys = value.members
        .filter(isRecord)
        .map(member => [member.providerName, member.scopeId, member.resourceId].map(part => String(part).toLowerCase()).join('|'));
      if (new Set(keys).size !== keys.length) errors.push(`${where}.members must not list the same resource twice.`);
    }
    const note = textError(`${where}.note`, value.note, AVAILABILITY_MODEL_LIMITS.noteLength, false);
    if (note) errors.push(note);
  } else {
    const name = textError(`${where}.name`, value.name, AVAILABILITY_MODEL_LIMITS.nameLength, true);
    if (name) errors.push(name);
    if (!(value.percent === null || (isFiniteNumber(value.percent) && value.percent >= 0 && value.percent <= 100))) {
      errors.push(`${where}.percent must be null or a number from 0 to 100.`);
    }
    const source = textError(`${where}.sourceNote`, value.sourceNote, AVAILABILITY_MODEL_LIMITS.noteLength, true);
    if (source) errors.push(source);
  }
  return errors;
};

/** Every problem with a model create or update body; empty when the body is valid. */
export function validateAvailabilityModelInput(value: unknown): string[] {
  if (!isRecord(value)) return ['The model must be an object.'];
  const errors: string[] = [];
  const name = textError('name', value.name, AVAILABILITY_MODEL_LIMITS.nameLength, true);
  if (name) errors.push(name);
  const description = textError('description', value.description, AVAILABILITY_MODEL_LIMITS.descriptionLength, false);
  if (description) errors.push(description);
  if (value.workloadId !== undefined && !isString(value.workloadId)) errors.push('workloadId must be a non-empty string.');
  if (!Array.isArray(value.paths) || value.paths.length === 0 || value.paths.length > AVAILABILITY_MODEL_LIMITS.paths) {
    errors.push(`paths must list 1 to ${AVAILABILITY_MODEL_LIMITS.paths} paths.`);
    return errors;
  }
  const pathIds = new Set<string>();
  value.paths.forEach((path, pathIndex) => {
    const where = `paths[${pathIndex}]`;
    if (!isRecord(path)) {
      errors.push(`${where} must be an object.`);
      return;
    }
    if (!isString(path.pathId)) errors.push(`${where}.pathId must be a non-empty string.`);
    else if (pathIds.has(path.pathId)) errors.push(`${where}.pathId '${path.pathId}' is repeated.`);
    else pathIds.add(path.pathId);
    const pathName = textError(`${where}.name`, path.name, AVAILABILITY_MODEL_LIMITS.nameLength, true);
    if (pathName) errors.push(pathName);
    const pathDescription = textError(`${where}.description`, path.description, AVAILABILITY_MODEL_LIMITS.descriptionLength, false);
    if (pathDescription) errors.push(pathDescription);
    if (!Array.isArray(path.steps) || path.steps.length === 0 || path.steps.length > AVAILABILITY_MODEL_LIMITS.stepsPerPath) {
      errors.push(`${where}.steps must list 1 to ${AVAILABILITY_MODEL_LIMITS.stepsPerPath} steps.`);
      return;
    }
    const stepIds = new Set<string>();
    path.steps.forEach((step, stepIndex) => {
      errors.push(...stepErrors(`${where}.steps[${stepIndex}]`, step));
      if (isRecord(step) && isString(step.stepId)) {
        if (stepIds.has(step.stepId)) errors.push(`${where}.steps[${stepIndex}].stepId '${step.stepId}' is repeated.`);
        stepIds.add(step.stepId);
      }
    });
  });
  return errors;
}

export const isAvailabilityModelInput = (value: unknown): value is AvailabilityModelInput => validateAvailabilityModelInput(value).length === 0;
