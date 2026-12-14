import React, { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Heart, Plus, Search, Trash2 } from 'lucide-react';
import { AthkarModule, LibraryCategory, PrayerSlot } from '../types/app';
import { BLESSED_DUA_TIMES, THEME_STYLES } from '../data/adhkarData';
import { ModuleIllustration } from './PastelIcons';

interface LibraryViewProps {
  modules: AthkarModule[];
  favoriteIds: string[];
  onToggleFavorite: (moduleId: string) => void;
  onOpenModule: (module: AthkarModule) => void;
  onQuickSchedule: (module: AthkarModule) => void;
  onOpenCreateLibraryDua: () => void;
  onOpenBlankDuaForSlot: (slot: PrayerSlot) => void;
  onDeleteCustomDua: (duaId: string) => void;
}

const CATEGORIES: LibraryCategory[] = [
  'All',
  'Morning / Evening / Night',
  'Protection',
  'High Reward',
  'Dua',
  'Blessed Times',
];

export function LibraryView({
  modules,
  favoriteIds,
  onToggleFavorite,
  onOpenModule,
  onQuickSchedule,
  onOpenCreateLibraryDua,
  onOpenBlankDuaForSlot,
  onDeleteCustomDua,
}: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<LibraryCategory>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const favoriteModules = useMemo(() => {
    return modules.filter(
      (m) =>
        favoriteIds.includes(m.id) &&
        (!query ||
          m.title.toLowerCase().includes(query) ||
          m.transliteration.toLowerCase().includes(query) ||
          m.translation.toLowerCase().includes(query))
    );
  }, [modules, favoriteIds, query]);

  const filteredModules = useMemo(() => {
    if (activeCategory === 'Blessed Times') return [];
    return modules.filter((m) => {
      const matchesCategory =
        activeCategory === 'All' || m.categories.includes(activeCategory);
      const matchesQuery =
        !query ||
        m.title.toLowerCase().includes(query) ||
        m.transliteration.toLowerCase().includes(query) ||
        m.translation.toLowerCase().includes(query) ||
        m.rewardHeadline.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [modules, activeCategory, query]);

  const filteredBlessedTimes = useMemo(() => {
    return BLESSED_DUA_TIMES.filter(
      (b) =>
        !query ||
        b.title.toLowerCase().includes(query) ||
        b.summary.toLowerCase().includes(query) ||
        b.hadith.toLowerCase().includes(query) ||
        b.bestWindow.toLowerCase().includes(query)
    );
  }, [query]);

  const renderCard = (mod: AthkarModule) => {
    const style = THEME_STYLES[mod.theme];
    const isFav = favoriteIds.includes(mod.id);
    const isConfirmingDelete = confirmDeleteId === mod.id;

    return (
      <div
        key={mod.id}
        onClick={() => {
          if (isConfirmingDelete) return;
          onOpenModule(mod);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (isConfirmingDelete) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenModule(mod);
          }
        }}
        className={`group rounded-3xl p-4 border ${style.card} ${style.border} hover:shadow-md active:scale-[0.985] transition-all flex flex-col justify-between min-h-[164px] cursor-pointer`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickSchedule(mod);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 dark:bg-black/30 text-[#1C191A] dark:text-[#F4EFF0] hover:bg-white dark:hover:bg-black/45 transition-colors cursor-pointer"
              aria-label={`Schedule ${mod.title}`}
              title="Add to Today's Schedule"
            >
              <Bookmark className="h-4 w-4" />
            </button>

            {mod.isCustomDua && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDeleteId(isConfirmingDelete ? null : mod.id);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 dark:bg-black/30 text-[#6E686A] dark:text-[#CFC8CB] hover:bg-[#FEE8EC] hover:text-[#A83850] dark:hover:bg-[#49212C] dark:hover:text-[#F6A5B8] transition-colors cursor-pointer"
                aria-label={`Delete ${mod.title}`}
                title="Delete personal dua"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <ModuleIllustration type={mod.illustration} size={46} />
        </div>

        <div className="mt-2.5 space-y-2.5">
          <div>
            <h4 className="text-[15px] font-extrabold text-[#1C191A] dark:text-[#F6F1F2] leading-snug line-clamp-2">
              {mod.title}
            </h4>
            <p className="text-[11px] text-[#524C4E] dark:text-[#D4CCD0] mt-0.5 line-clamp-1">
              {mod.targetCount > 1 ? `${mod.targetCount}× · ` : ''}
              {mod.shortSubtitle}
            </p>
          </div>

          {isConfirmingDelete ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-2 rounded-2xl bg-white/95 dark:bg-[#1E1A1C]/95 px-2.5 py-2 border border-[#E7C6CE] dark:border-[#55313B]"
            >
              <span className="text-[11px] font-bold text-[#7D2B3E] dark:text-[#F2A7B8] pl-0.5">
                Delete dua?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#5C5558] dark:text-[#C5BDC0] hover:bg-[#F2EEEC] dark:hover:bg-[#2F2A2C] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomDua(mod.id);
                    setConfirmDeleteId(null);
                  }}
                  className="rounded-full bg-[#B43D56] hover:bg-[#993047] px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-0.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] group-hover:bg-[#8B5D66] dark:group-hover:bg-[#D4A0AB] transition-colors">
                <ArrowRight className="h-4 w-4" />
              </span>

              {/* Heart favorite button in bottom-right corner */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(mod.id);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-black/35 shadow-xs hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                aria-label={isFav ? `Unfavorite ${mod.title}` : `Favorite ${mod.title}`}
              >
                <Heart
                  className={`h-4 w-4 transition-colors ${
                    isFav ? 'fill-[#A8586B] text-[#A8586B] dark:fill-[#E07E95] dark:text-[#E07E95]' : 'text-[#8C8587] dark:text-[#D4CCD0]'
                  }`}
                />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#8C8587] dark:text-[#968E91]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search athkar, rewards, or blessed dua times..."
          className="w-full min-h-[48px] rounded-full bg-[#F4F1F0] dark:bg-[#211E20] pl-11 pr-4 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2A2527] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
        />
      </div>

      {/* Your Favorites Section (auto-surfaces favorited cards to the top!) */}
      {favoriteModules.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">Your Favorites</h2>
            <span className="text-xs font-semibold text-[#736D6F] dark:text-[#9D9598]">
              {favoriteModules.length} saved
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
            {favoriteModules.map(renderCard)}
          </div>

          <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
            Tap any card to learn the hadith &amp; reward, then count with the digital tasbih.
          </p>
        </section>
      )}

      {/* Main Scrollable Athkar Library */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">Athkar Library</h2>
          <button
            type="button"
            onClick={onOpenCreateLibraryDua}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F3F0EE] dark:bg-[#272325] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#8B5D66] dark:text-[#C5939D]" />
            <span>Write Custom Dua</span>
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-4 overflow-x-auto pb-1 border-b border-[#EDE9E7] dark:border-[#2B2628]">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative pb-2.5 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'font-extrabold text-[#1C191A] dark:text-[#F4EFF0]'
                    : 'font-medium text-[#736D6F] dark:text-[#9D9598] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                }`}
              >
                {cat}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#1C191A] dark:bg-[#F4EFF0]" />
                )}
              </button>
            );
          })}
        </div>

        {activeCategory === 'Blessed Times' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredBlessedTimes.map((item) => {
              const style = THEME_STYLES[item.theme];
              return (
                <article
                  key={item.id}
                  className={`rounded-3xl p-5 border ${style.card} ${style.border} flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#524C4E] dark:text-[#D4CCD0]">
                      <span>{String(item.number).padStart(2, '0')}. {item.bestWindow}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F6F1F2] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#4A4446] dark:text-[#DCD5D8] leading-relaxed">{item.summary}</p>
                    <blockquote className="rounded-2xl bg-white/80 dark:bg-black/25 p-3 text-xs text-[#383335] dark:text-[#EDE7E9] leading-relaxed">
                      {item.hadith}
                      <footer className="mt-1.5 text-[11px] font-semibold text-[#6E686A] dark:text-[#BFB7BA]">
                        — {item.source}
                      </footer>
                    </blockquote>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenBlankDuaForSlot(item.recommendedSlot)}
                    className="self-start inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] hover:bg-[#8B5D66] dark:hover:bg-[#E2DCDE] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Schedule a Dua for this time</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : filteredModules.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredModules.map(renderCard)}
          </div>
        ) : (
          <div className="rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">No matching athkar found</p>
            <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
              Try clearing your search or write a personal custom dua to add to your library.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
