// Schemas for what the renderer may send. Pure.
import * as z from 'zod/mini';
import { MAIN } from './constants';

const side = () => z.number().check(z.minimum(0), z.maximum(100_000));
const offset = () => z.number().check(z.minimum(-100_000), z.maximum(100_000));

export const interactSchema = z.enum(['hover', 'click', 'pet']);

export const hitRegionsSchema = z
  .array(z.object({ x: offset(), y: offset(), width: side(), height: side() }))
  .check(z.maxLength(MAIN.maxHitRegions));

export const bubbleIdSchema = z.string().check(z.minLength(1), z.maxLength(128));

/** The part of an IPC event that identifies who sent it. */
export type SenderEvent = { sender: unknown; senderFrame: unknown };

/** Only the pet window's own top frame may talk to the main process. */
export function isTrustedSender(
  event: SenderEvent,
  contents: { mainFrame: unknown } | null,
): boolean {
  return (
    contents !== null &&
    event.sender === contents &&
    event.senderFrame !== null &&
    event.senderFrame === contents.mainFrame
  );
}
