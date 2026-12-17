import { ChevronDown, ChevronUp, Compass, Flame, Volume2, VolumeX } from 'lucide-react';
import type { DishCourseId, LightingMood } from '../data/restaurantData';
import type { InspectablePartId } from '../three/restaurantScene';

interface CinemaDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  inspectMode: boolean;
  onToggleInspectMode: () => void;
  activeCourse: DishCourseId;
  onSelectCourse: (course: DishCourseId) => void;
  lightingMood: LightingMood;
  onSelectMood: (mood: LightingMood) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  hoveredPart: InspectablePartId;
}

const COURSE_OPTIONS: Array<{ id: DishCourseId; label: string }> = [
  { id: 'karahi', label: 'White Karahi' },
  { id: 'bbq', label: 'BBQ Sigri' },
  { id: 'steak', label: 'Tarragon Steak' },
];

const MOOD_OPTIONS: Array<{ id: LightingMood; label: string }> = [
  { id: 'candlelight', label: 'Candlelight' },
  { id: 'pass', label: 'Grill Pass' },
  { id: 'midnight', label: 'Midnight' },
];

export function CinemaDock({
  collapsed,
  onToggleCollapsed,
  inspectMode,
  onToggleInspectMode,
  activeCourse,
  onSelectCourse,
  lightingMood,
  onSelectMood,
  audioEnabled,
  onToggleAudio,
  hoveredPart,
}: CinemaDockProps) {
  const partLabel =
    hoveredPart === 'dish'
      ? 'Click centerpiece to rotate & switch dish'
      : hoveredPart === 'drink'
        ? 'Mint-lime chiller & brass carafe'
        : hoveredPart === 'candle'
          ? 'Artisanal beeswax candle lantern'
          : null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 max-w-[min(940px,94vw)] flex flex-col items-center pointer-events-none">
      {partLabel && (
        <div className="glass-panel mb-2 px-3 py-1 rounded-md text-xs text-[#F6D58E] whitespace-nowrap">
          {partLabel}
        </div>
      )}

      <button
        type="button"
        onClick={onToggleCollapsed}
        className="glass-panel pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[#D1C7BE] hover:text-[#FAF6F0] hover:border-[#D62828]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-[#E6B34B]" />
            <span>3D Stage Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-[#E6B34B]" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      <div
        className={`glass-panel pointer-events-auto w-full rounded-xl px-3 py-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed
            ? 'translate-y-6 opacity-0 pointer-events-none h-0 py-0 overflow-hidden border-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5 md:gap-4">
          <button
            type="button"
            onClick={onToggleInspectMode}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inspectMode
                ? 'bg-[#D62828] text-[#FAF6F0]'
                : 'bg-white/[0.06] text-[#ECE3DB] hover:bg-white/[0.1] border border-white/10'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{inspectMode ? 'Exit 360° Inspect' : '360° Table View'}</span>
          </button>

          <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-white/12" />

          <div className="flex items-center gap-1 rounded-lg bg-black/40 p-1 border border-white/10">
            {COURSE_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCourse(c.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCourse === c.id
                    ? 'bg-[#D62828] text-[#FAF6F0]'
                    : 'text-[#C2B7AE] hover:text-[#FAF6F0]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-white/12" />

          <div className="flex items-center gap-1 rounded-lg bg-black/40 p-1 border border-white/10">
            <Flame className="mx-1.5 h-3.5 w-3.5 text-[#D62828] shrink-0" aria-hidden="true" />
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMood(m.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lightingMood === m.id
                    ? 'bg-[#E6B34B]/20 text-[#F6D58E]'
                    : 'text-[#B4A99F] hover:text-[#FAF6F0]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-white/12" />

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              audioEnabled
                ? 'border-[#E6B34B]/60 bg-[#E6B34B]/15 text-[#F6D58E]'
                : 'border-white/10 bg-white/[0.06] text-[#C2B7AE] hover:text-[#FAF6F0]'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
