const DRAFT_KEY = 'noteflow.draftNotes';
const MEETING_PREFIX = 'noteflow.meetingNotes.';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getDraftNotes(): string {
  if (!isBrowser()) return '';
  try {
    return window.localStorage.getItem(DRAFT_KEY) || '';
  } catch {
    return '';
  }
}

export function setDraftNotes(text: string): void {
  if (!isBrowser()) return;
  try {
    if (text) {
      window.localStorage.setItem(DRAFT_KEY, text);
    } else {
      window.localStorage.removeItem(DRAFT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getMeetingNotes(meetingId: string): string {
  if (!isBrowser() || !meetingId) return '';
  try {
    return window.localStorage.getItem(`${MEETING_PREFIX}${meetingId}`) || '';
  } catch {
    return '';
  }
}

export function setMeetingNotes(meetingId: string, text: string): void {
  if (!isBrowser() || !meetingId) return;
  try {
    if (text) {
      window.localStorage.setItem(`${MEETING_PREFIX}${meetingId}`, text);
    } else {
      window.localStorage.removeItem(`${MEETING_PREFIX}${meetingId}`);
    }
  } catch {
    // Ignore storage quota errors
  }
}

/** Move live recording draft notes onto the newly saved meeting ID. */
export function promoteDraftNotesToMeeting(meetingId: string): void {
  if (!meetingId) return;
  const draft = getDraftNotes().trim();
  if (!draft) return;
  setMeetingNotes(meetingId, draft);
  setDraftNotes('');
}

/** Combine user's manual scratchpad notes with an optional custom prompt. */
export function mergeNotesIntoPrompt(customPrompt: string, notes: string): string {
  const cleanNotes = notes.trim();
  const cleanPrompt = customPrompt.trim();
  if (!cleanNotes) return cleanPrompt;

  const notesBlock =
    "User's own notes taken during the meeting (prioritize these points, decisions, and action items):\n" +
    cleanNotes;

  return cleanPrompt ? `${cleanPrompt}\n\n${notesBlock}` : notesBlock;
}
