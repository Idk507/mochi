// Contract between the Electron main process and the renderer.
import type { PetManifest } from './petpack';
import type { Command, CommandResponse, PetSummary } from './protocol';
import type { Corner } from './settings';
import type { PetViewState } from './types';

export const IPC = {
  // main → renderer
  view: 'mochi:view',
  pet: 'mochi:pet',
  openPanel: 'mochi:open-panel',
  layout: 'mochi:layout',
  chatBadge: 'mochi:chat-badge',
  // renderer → main
  panelOpen: 'mochi:panel-open',
  toggleChat: 'mochi:toggle-chat',
  ready: 'mochi:ready',
  interact: 'mochi:interact',
  dragStart: 'mochi:drag-start',
  dragEnd: 'mochi:drag-end',
  hitRegions: 'mochi:hit-regions',
  dismissBubble: 'mochi:dismiss-bubble',
  // renderer → main, with a reply
  command: 'mochi:command',
  listPets: 'mochi:list-pets',
} as const;

/** What the pet's chat button should show. */
export type ChatBadge = { open: boolean; docked: boolean; unread: number; busy: boolean };

/** CSS pixels relative to the window's top-left corner. */
export type Rect = { x: number; y: number; width: number; height: number };

export type PetAssets = {
  manifest: PetManifest;
  /** data: URL of the sprite sheet (the renderer's CSP blocks file: URLs). */
  sheet: string;
};

/** Exposed by the preload script as `window.mochi`. */
export type MochiApi = {
  /** Call once listeners are attached; main replies with the pet and the view. */
  ready(): void;
  onView(listener: (view: PetViewState) => void): void;
  onPet(listener: (pet: PetAssets) => void): void;
  onOpenPanel(listener: () => void): void;
  /** Which window corner to draw the pet in. */
  onLayout(listener: (corner: Corner) => void): void;
  /** The window takes keyboard focus only while the panel is open. */
  setPanelOpen(open: boolean): void;
  /** One click opens the chat beside the pet; the next tucks it away. */
  toggleChat(): void;
  onChatBadge(listener: (badge: ChatBadge) => void): void;
  interact(interaction: 'hover' | 'click' | 'pet'): void;
  /** Main moves the window with the cursor between these two calls. */
  dragStart(): void;
  dragEnd(): void;
  /** Areas that should receive the mouse; everywhere else is click-through. */
  setHitRegions(regions: Rect[]): void;
  dismissBubble(id: string): void;
  command(command: Command): Promise<CommandResponse>;
  listPets(): Promise<PetSummary[]>;
};
