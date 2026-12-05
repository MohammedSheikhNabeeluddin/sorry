import React from 'react';
import { FLOWER_NOTES, FlowerNote } from '../utils/bloomSequence';

interface FlowerNoteDrawerProps {
  selectedNote: FlowerNote | null;
  onSelectNote: (id: string) => void;
  bloomReady: boolean;
}

export const FlowerNoteDrawer: React.FC<FlowerNoteDrawerProps> = ({
  selectedNote,
  onSelectNote,
  bloomReady,
}) => {
  if (!bloomReady) {
    return (
      <div className="mt-2 text-center text-xs text-[#C7B2B8]">
        Watch slowly as each lily and virtual rose opens for Nidhi
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3">
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        role="group"
        aria-label="Select a bloom to read its promise"
      >
        {FLOWER_NOTES.map((note) => {
          const active = selectedNote?.id === note.id;
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2] ${
                active
                  ? 'bg-[#B8294A] text-white'
                  : 'bg-white/5 text-[#DFCDD2] hover:bg-white/10 hover:text-white'
              }`}
            >
              {note.label}
            </button>
          );
        })}
      </div>

      {selectedNote ? (
        <div
          data-testid="flower-note-card"
          className="rounded-xl border border-[#F5DDE3]/15 bg-[#1D1015]/95 px-5 py-4 text-left"
        >
          <div className="flex items-center gap-2 text-xs text-[#E8B4BE]">
            <span>{selectedNote.label}</span>
            <span aria-hidden="true">·</span>
            <span className="italic">{selectedNote.endearment}</span>
          </div>
          <h3 className="mt-1 font-serif text-xl font-medium text-[#FAF5F0]">
            {selectedNote.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#DFCDD2]">
            {selectedNote.message}
          </p>
        </div>
      ) : (
        <p className="text-center text-xs text-[#C7B2B8]">
          Tap any lily or rose above to read a promise made for you
        </p>
      )}
    </div>
  );
};
