import { uploadData } from 'aws-amplify/storage';
import { client, type Actor, type Errand, type ErrandStatus } from './client';

export type Me = { userId: string; name: string };

function throwIfErrors(errors: { message: string }[] | undefined, what: string) {
  if (errors?.length) throw new Error(`${what}: ${errors.map((e) => e.message).join('; ')}`);
}

/** Append one entry to an errand's live timeline. */
export async function addEvent(input: {
  errandId: string;
  status: ErrandStatus;
  actor: Actor;
  actorName: string;
  note?: string;
  photoPath?: string;
}) {
  const { data, errors } = await client.models.StatusEvent.create(input);
  throwIfErrors(errors, 'Could not record the update');
  return data;
}

/** Move an errand to a new status and stamp the timeline in one go. */
export async function advance(
  errand: Errand,
  status: ErrandStatus,
  actor: Actor,
  me: Me,
  note: string | undefined,
  extra: Partial<Pick<Errand, 'runnerId' | 'runnerName' | 'fundedAt' | 'completedAt'>> = {},
  photoPath?: string,
) {
  const { errors } = await client.models.Errand.update({ id: errand.id, status, ...extra });
  throwIfErrors(errors, 'Could not update the errand');
  await addEvent({ errandId: errand.id, status, actor, actorName: me.name, note, photoPath });
}

/** Upload a receipt photo under the errand's own prefix and return its S3 path. */
export async function uploadReceipt(errandId: string, file: File) {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60);
  const path = `receipts/${errandId}/${Date.now()}-${safe}`;
  await uploadData({ path, data: file, options: { contentType: file.type || 'image/jpeg' } }).result;
  return path;
}
