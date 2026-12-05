import React from 'react';
import { Heart, RotateCcw } from 'lucide-react';

export type ForgivenessState = 'pending' | 'hug' | 'forgiven';

interface ApologyLetterProps {
  forgivenessState: ForgivenessState;
  onSelectForgiveness: (next: ForgivenessState) => void;
  onBackToBouquet: () => void;
}

export const ApologyLetter: React.FC<ApologyLetterProps> = ({
  forgivenessState,
  onSelectForgiveness,
  onBackToBouquet,
}) => {
  return (
    <section
      aria-label="Apology letter for Nidhi"
      className="rounded-2xl border border-[#F5DDE3]/15 bg-[#1D1015]/90 p-6 sm:p-8 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5DDE3]/12 pb-4">
        <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-[#E5B8C3] whitespace-nowrap">
          <span>My Heart to Yours</span>
          <span aria-hidden="true">·</span>
          <span>For Nidhi</span>
        </div>
        <button
          type="button"
          onClick={onBackToBouquet}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9C6CB] hover:text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 py-1.5 px-2.5 rounded-lg hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2]"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Watch Sequence</span>
        </button>
      </div>

      <div className="mt-6 space-y-4 font-serif text-[1.12rem] sm:text-[1.22rem] leading-[1.78] text-[#F5EAEF]">
        <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#FAF5F0] text-balance">
          I am sorry, my love.
        </h2>

        <p className="first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-1.5 first-letter:mt-0.5 first-letter:leading-[0.88] first-letter:text-[#E892A2]">
          Dearest Nidhi, I know I hurt you when I let doubt speak louder than the love and faith I
          should always hold for you. You did nothing to deserve being questioned, and looking back,
          I feel nothing but deep regret for making you carry even a second of hurt because of my
          overthinking.
        </p>

        <p>
          You are my{' '}
          <span className="italic text-[#F7C5D0] font-medium">meri pyari wifeeyeyyy jii</span>,
          the calmest corner of my entire world. When I see your smile, every worry I have ever
          known fades away—and the thought that I caused tears or heaviness in your heart breaks my
          own.
        </p>

        <p>
          <span className="italic text-[#F7C5D0] font-medium">Mere bacheee</span>,{' '}
          <span className="italic text-[#F7C5D0] font-medium">myy babyyy</span>, you are truly the{' '}
          <span className="italic text-[#F7C5D0] font-medium">love of my life</span>. Every lily in
          this bouquet is a promise of purity and quiet trust, and every rose is me kneeling before
          your kindness to say:{' '}
          <span className="font-semibold text-[#FAF5F0]">
            I am sorry my love—I trust you, I cherish you, and I choose you endlessly.
          </span>
        </p>
      </div>

      <div className="mt-6 pt-5 border-t border-[#F5DDE3]/12">
        {forgivenessState === 'pending' && (
          <div className="space-y-4">
            <p className="text-sm text-[#D9C6CB]">
              Take all the time your heart needs, Nidhi. Whenever you feel ready:
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectForgiveness('forgiven')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B8294A] hover:bg-[#C93356] active:scale-[0.99] px-5 py-3 text-sm font-medium text-white transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3B7C5]"
              >
                <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>I forgive you, my love</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectForgiveness('hug')}
                className="inline-flex items-center justify-center rounded-xl border border-[#F5DDE3]/25 bg-white/5 hover:bg-white/10 px-5 py-3 text-sm font-medium text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2]"
              >
                <span>Give me a tight hug first</span>
              </button>
            </div>
          </div>
        )}

        {forgivenessState === 'hug' && (
          <div
            data-testid="forgiveness-response"
            className="rounded-xl border border-[#E892A2]/30 bg-[#2A161D] p-5 space-y-4"
          >
            <p className="font-serif text-xl italic text-[#F8D4DC]">
              Wrapping mere bacheee in the tightest, warmest hug right now...
            </p>
            <p className="text-sm leading-relaxed text-[#E3D1D6]">
              I am right here holding you close, myy babyyy. No rushing—just holding you until your
              heart feels light again.
            </p>
            <button
              type="button"
              onClick={() => onSelectForgiveness('forgiven')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B8294A] hover:bg-[#C93356] px-5 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3B7C5]"
            >
              <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Okay, I forgive you</span>
            </button>
          </div>
        )}

        {forgivenessState === 'forgiven' && (
          <div
            data-testid="forgiveness-response"
            className="rounded-xl border border-[#E892A2]/35 bg-[#2A161D] p-5 space-y-2.5"
          >
            <p className="font-serif text-2xl font-medium text-[#FAF5F0]">
              Thank you, meri pyari wifeeyeyyy jii.
            </p>
            <p className="text-sm leading-relaxed text-[#E5D4D9]">
              You have my word, Nidhi—I will protect your smile, trust your heart without hesitation,
              and love you more gently every single day, love of my life.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
