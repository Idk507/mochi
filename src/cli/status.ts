// `mochi status`: a readable summary of the app and its sessions.
import { getStatus, type Status } from './client';
import { EXIT, type Io } from './io';
import { printable } from './text';

const flag = (value: boolean) => (value ? 'on' : 'off');

export function formatStatus(status: Status & { port: number }): string[] {
  const pet = status.pets.find((entry) => entry.id === status.petId);
  const lines = [
    `Mochi ${status.version} is running on port ${status.port}`,
    `Pet:      ${pet?.name ?? status.petId} (${status.visible ? 'awake' : 'tucked away'})`,
    `Mood:     ${status.emotion}`,
    `Bond:     ${status.bond.levelName} (${Math.floor(status.bond.value)}/100)`,
    `Streak:   ${status.streakDays} day(s)`,
    `Quiet:    ${flag(status.quiet)}    Focus: ${flag(status.focus)}`,
    `Pets:     ${status.pets.map((entry) => entry.id).join(', ')}`,
    status.sessions.length === 0 ? 'Sessions: none' : `Sessions: ${status.sessions.length}`,
  ];
  for (const session of status.sessions) {
    const tool = session.tool ? ` (${session.tool})` : '';
    lines.push(`  ${session.project}: ${session.activity}${tool}`);
  }
  return lines.map(printable);
}

export async function runStatus(io: Io): Promise<number> {
  const status = await getStatus(io.env);
  for (const line of formatStatus(status)) io.out(line);
  return EXIT.ok;
}
