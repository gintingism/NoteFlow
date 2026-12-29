import { Transcript } from '@core/types';
import { SpeakerNames, withSpeaker } from '@core/lib/speaker';

export type ExportFormat = 'md' | 'txt' | 'srt';

interface MeetingExportInput {
  title: string;
  createdAt: string;
  summaryMarkdown?: string;
  notes?: string;
  transcripts: Transcript[];
  speakerNames: SpeakerNames;
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80);
  return cleaned || 'meeting-notes';
}

function formatClock(seconds: number | undefined, fallback?: string): string {
  if (seconds === undefined || Number.isNaN(seconds)) {
    return fallback || '00:00';
  }
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const msTotal = Math.round(safe * 1000);
  const hrs = Math.floor(msTotal / 3_600_000);
  const mins = Math.floor((msTotal % 3_600_000) / 60_000);
  const secs = Math.floor((msTotal % 60_000) / 1000);
  const ms = msTotal % 1000;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
}

function collectSpeakers(transcripts: Transcript[], speakerNames: SpeakerNames): string[] {
  const seen = new Set<string>();
  for (const t of transcripts) {
    if (!t.speaker) continue;
    const label = speakerNames[t.speaker]?.trim() || t.speaker;
    if (label) seen.add(label);
  }
  return Array.from(seen);
}

function yamlEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
}

export function buildMeetingMarkdown({
  title,
  createdAt,
  summaryMarkdown,
  notes,
  transcripts,
  speakerNames,
}: MeetingExportInput): string {
  const dateObj = new Date(createdAt);
  const isoDate = Number.isNaN(dateObj.getTime()) ? createdAt : dateObj.toISOString();
  const speakers = collectSpeakers(transcripts, speakerNames);

  const lines: string[] = [
    '---',
    `title: "${yamlEscape(title)}"`,
    `date: "${yamlEscape(isoDate)}"`,
    'source: NoteFlow',
  ];

  if (speakers.length > 0) {
    lines.push(`speakers: [${speakers.map((s) => `"${yamlEscape(s)}"`).join(', ')}]`);
  }

  lines.push('---', '', `# ${title}`, '');

  if (summaryMarkdown?.trim()) {
    lines.push(summaryMarkdown.trim(), '');
  }

  if (notes?.trim()) {
    lines.push('## Notes', '', notes.trim(), '');
  }

  if (transcripts.length > 0) {
    lines.push('## Transcript', '');
    for (const seg of transcripts) {
      const ts = formatClock(seg.audio_start_time, seg.timestamp);
      const body = withSpeaker(seg.text, seg.speaker, speakerNames);
      lines.push(`- **[${ts}]** ${body}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildMeetingTxt({
  title,
  createdAt,
  summaryMarkdown,
  notes,
  transcripts,
  speakerNames,
}: MeetingExportInput): string {
  const lines: string[] = [title, createdAt, ''];

  if (summaryMarkdown?.trim()) {
    lines.push('SUMMARY', '-------', summaryMarkdown.trim(), '');
  }

  if (notes?.trim()) {
    lines.push('NOTES', '-----', notes.trim(), '');
  }

  if (transcripts.length > 0) {
    lines.push('TRANSCRIPT', '----------');
    for (const seg of transcripts) {
      const ts = formatClock(seg.audio_start_time, seg.timestamp);
      const body = withSpeaker(seg.text, seg.speaker, speakerNames);
      lines.push(`[${ts}] ${body}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildMeetingSrt(
  transcripts: Transcript[],
  speakerNames: SpeakerNames
): string {
  const blocks: string[] = [];

  for (let i = 0; i < transcripts.length; i++) {
    const seg = transcripts[i];
    const start =
      typeof seg.audio_start_time === 'number' && !Number.isNaN(seg.audio_start_time)
        ? seg.audio_start_time
        : i * 4;
    const rawEnd =
      typeof seg.audio_end_time === 'number' && !Number.isNaN(seg.audio_end_time)
        ? seg.audio_end_time
        : start + Math.max(seg.duration ?? 4, 1);
    const end = Math.max(rawEnd, start + 0.5);
    const body = withSpeaker(seg.text, seg.speaker, speakerNames).trim();
    if (!body) continue;

    blocks.push(
      `${blocks.length + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${body}`
    );
  }

  return blocks.join('\n\n') + (blocks.length > 0 ? '\n' : '');
}

export function exportMeetingFile(input: MeetingExportInput, format: ExportFormat): void {
  const base = sanitizeFilename(input.title);
  let content: string;
  let mime: string;

  if (format === 'md') {
    content = buildMeetingMarkdown(input);
    mime = 'text/markdown;charset=utf-8';
  } else if (format === 'txt') {
    content = buildMeetingTxt(input);
    mime = 'text/plain;charset=utf-8';
  } else {
    content = buildMeetingSrt(input.transcripts, input.speakerNames);
    mime = 'application/x-subrip;charset=utf-8';
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${base}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
