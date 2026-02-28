import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Voice {
    soprano: string;
    alto: string;
    tenor: string;
    bass: string;
}

export interface Beat {
    voices: Voice;
    lyrics: { [verse: number]: string };
    hasBarAfter: boolean; // Bar line appears AFTER this beat
    hasDoubleBarAfter?: boolean; // Double bar line || appears AFTER this beat
}

export interface Measure {
    beats: Beat[];
}

export interface Song {
    id: string;
    title: string;
    keySignature: string;
    measures: Measure[];
    hasChorus: boolean;
    chorusMeasures: Measure[];
    createdAt: number;
    updatedAt: number;
}

export type VoiceType = 'soprano' | 'alto' | 'tenor' | 'bass';
export type AppMode = 'lyrics' | 'notes' | 'library' | 'sing';

interface CursorPosition {
    measureIndex: number;
    beatIndex: number;
    voice: VoiceType | 'lyrics';
    verseNumber: number;
    isChorus: boolean;
}

interface SongState {
    song: Song;
    cursor: CursorPosition;
    mode: AppMode;
    currentVerseInput: number;
    verseLyrics: { [key: number]: string };
    chorusLyrics: string;
    savedSongs: Song[];
    isSaving: boolean;
    // Undo/redo
    history: Song[];
    historyIndex: number;
    canUndo: boolean;
    canRedo: boolean;
    setCursor: (cursor: Partial<CursorPosition>) => void;
    addCharacter: (char: string) => void;
    deleteCharacter: () => void;
    advanceToNextBeat: () => void;
    goToPreviousBeat: () => void;
    setActiveVoice: (voice: VoiceType | 'lyrics') => void;
    resetSong: () => void;
    setMode: (mode: AppMode) => void;
    setCurrentVerseInput: (verse: number) => void;
    setVerseLyrics: (verse: number, lyrics: string) => void;
    setChorusLyrics: (lyrics: string) => void;
    generateFromLyrics: () => void;
    setTitle: (title: string) => void;
    setKeySignature: (key: string) => void;
    saveSong: () => Promise<void>;
    loadSongs: () => Promise<void>;
    loadSong: (id: string) => void;
    deleteSong: (id: string) => Promise<void>;
    undo: () => void;
    redo: () => void;
    pushHistory: () => void;
    toggleBarLine: () => void;
    toggleDoubleBar: () => void;
}

const createEmptyBeat = (lyricsMap: { [v: number]: string } = {}, hasBarAfter = false): Beat => ({
    voices: { soprano: '', alto: '', tenor: '', bass: '' },
    lyrics: lyricsMap,
    hasBarAfter,
});

const createEmptyMeasure = (): Measure => ({
    beats: [createEmptyBeat(), createEmptyBeat(), createEmptyBeat(), createEmptyBeat()],
});

const createNewSong = (): Song => ({
    id: Date.now().toString(),
    title: 'Untitled Song',
    keySignature: 'Doh is C',
    measures: [createEmptyMeasure()],
    hasChorus: false,
    chorusMeasures: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
});

const STORAGE_KEY = 'solfa_songs';

// Parse lyrics and find bar positions
const parseLyrics = (lyrics: string): { syllables: string[], barAfterPositions: number[] } => {
    const tokens = lyrics.trim().split(/\s+/).filter(s => s);
    const syllables: string[] = [];
    const barAfterPositions: number[] = [];

    for (let i = 0; i < tokens.length; i++) {
        if (tokens[i] === '|') {
            // Bar comes after the previous syllable
            if (syllables.length > 0) {
                barAfterPositions.push(syllables.length - 1);
            }
        } else {
            syllables.push(tokens[i]);
        }
    }

    return { syllables, barAfterPositions };
};

export const useSongStore = create<SongState>((set, get) => ({
    song: createNewSong(),
    cursor: { measureIndex: 0, beatIndex: 0, voice: 'soprano', verseNumber: 1, isChorus: false },
    mode: 'library',
    currentVerseInput: 1,
    verseLyrics: { 1: '', 2: '', 3: '', 4: '' },
    chorusLyrics: '',
    savedSongs: [],
    isSaving: false,
    history: [],
    historyIndex: -1,
    canUndo: false,
    canRedo: false,

    pushHistory: () => {
        set((state) => {
            const newHistory = state.history.slice(0, state.historyIndex + 1);
            newHistory.push(JSON.parse(JSON.stringify(state.song)));
            // Keep max 50 history items
            if (newHistory.length > 50) newHistory.shift();
            return {
                history: newHistory,
                historyIndex: newHistory.length - 1,
                canUndo: newHistory.length > 1,
                canRedo: false,
            };
        });
    },

    undo: () => {
        set((state) => {
            if (state.historyIndex <= 0) return state;
            const newIndex = state.historyIndex - 1;
            return {
                song: JSON.parse(JSON.stringify(state.history[newIndex])),
                historyIndex: newIndex,
                canUndo: newIndex > 0,
                canRedo: true,
            };
        });
    },

    redo: () => {
        set((state) => {
            if (state.historyIndex >= state.history.length - 1) return state;
            const newIndex = state.historyIndex + 1;
            return {
                song: JSON.parse(JSON.stringify(state.history[newIndex])),
                historyIndex: newIndex,
                canUndo: true,
                canRedo: newIndex < state.history.length - 1,
            };
        });
    },

    setCursor: (newCursor) => set((state) => ({ cursor: { ...state.cursor, ...newCursor } })),

    addCharacter: (char) => {
        set((state) => {
            const { measureIndex, beatIndex, voice, verseNumber, isChorus } = state.cursor;
            const measures = isChorus ? [...state.song.chorusMeasures] : [...state.song.measures];
            if (!measures[measureIndex]?.beats[beatIndex]) return state;

            const newMeasures = JSON.parse(JSON.stringify(measures));

            if (voice === 'lyrics') {
                newMeasures[measureIndex].beats[beatIndex].lyrics[verseNumber] =
                    (newMeasures[measureIndex].beats[beatIndex].lyrics[verseNumber] || '') + char;
            } else {
                newMeasures[measureIndex].beats[beatIndex].voices[voice] += char;
            }

            if (isChorus) {
                return { song: { ...state.song, chorusMeasures: newMeasures, updatedAt: Date.now() } };
            }
            return { song: { ...state.song, measures: newMeasures, updatedAt: Date.now() } };
        });
    },

    deleteCharacter: () => {
        set((state) => {
            const { measureIndex, beatIndex, voice, verseNumber, isChorus } = state.cursor;
            const measures = isChorus ? [...state.song.chorusMeasures] : [...state.song.measures];
            if (!measures[measureIndex]?.beats[beatIndex]) return state;

            const newMeasures = JSON.parse(JSON.stringify(measures));

            if (voice === 'lyrics') {
                const current = newMeasures[measureIndex].beats[beatIndex].lyrics[verseNumber] || '';
                if (current.length === 0) return state;
                newMeasures[measureIndex].beats[beatIndex].lyrics[verseNumber] = current.slice(0, -1);
            } else {
                const current = newMeasures[measureIndex].beats[beatIndex].voices[voice];
                if (current.length === 0) return state;
                newMeasures[measureIndex].beats[beatIndex].voices[voice] = current.slice(0, -1);
            }

            if (isChorus) {
                return { song: { ...state.song, chorusMeasures: newMeasures, updatedAt: Date.now() } };
            }
            return { song: { ...state.song, measures: newMeasures, updatedAt: Date.now() } };
        });
    },

    advanceToNextBeat: () => {
        set((state) => {
            const { measureIndex, beatIndex, isChorus } = state.cursor;
            const measures = isChorus ? state.song.chorusMeasures : state.song.measures;
            const currentMeasure = measures[measureIndex];
            if (!currentMeasure) return state;

            if (beatIndex < currentMeasure.beats.length - 1) {
                return { cursor: { ...state.cursor, beatIndex: beatIndex + 1 } };
            } else if (measureIndex < measures.length - 1) {
                return { cursor: { ...state.cursor, measureIndex: measureIndex + 1, beatIndex: 0 } };
            }
            return state;
        });
    },

    goToPreviousBeat: () => {
        set((state) => {
            const { measureIndex, beatIndex, isChorus } = state.cursor;
            const measures = isChorus ? state.song.chorusMeasures : state.song.measures;

            if (beatIndex > 0) {
                return { cursor: { ...state.cursor, beatIndex: beatIndex - 1 } };
            } else if (measureIndex > 0) {
                const prevMeasure = measures[measureIndex - 1];
                return { cursor: { ...state.cursor, measureIndex: measureIndex - 1, beatIndex: prevMeasure.beats.length - 1 } };
            }
            return state;
        });
    },

    setActiveVoice: (voice) => set((state) => ({ cursor: { ...state.cursor, voice } })),

    toggleBarLine: () => {
        set((state) => {
            const { measureIndex, beatIndex, isChorus } = state.cursor;
            const measures = isChorus ? [...state.song.chorusMeasures] : [...state.song.measures];
            const measure = { ...measures[measureIndex] };
            const beats = [...measure.beats];
            const beat = { ...beats[beatIndex] };

            beat.hasBarAfter = !beat.hasBarAfter;
            // If adding a bar, remove double bar
            if (beat.hasBarAfter) beat.hasDoubleBarAfter = false;

            beats[beatIndex] = beat;
            measure.beats = beats;
            measures[measureIndex] = measure;

            if (isChorus) {
                return { song: { ...state.song, chorusMeasures: measures, updatedAt: Date.now() } };
            }
            return { song: { ...state.song, measures, updatedAt: Date.now() } };
        });
    },

    toggleDoubleBar: () => {
        set((state) => {
            const { measureIndex, beatIndex, isChorus } = state.cursor;
            const measures = isChorus ? [...state.song.chorusMeasures] : [...state.song.measures];
            const measure = { ...measures[measureIndex] };
            const beats = [...measure.beats];
            const beat = { ...beats[beatIndex] };

            beat.hasDoubleBarAfter = !beat.hasDoubleBarAfter;
            // If adding double bar, remove single bar
            if (beat.hasDoubleBarAfter) beat.hasBarAfter = false;

            beats[beatIndex] = beat;
            measure.beats = beats;
            measures[measureIndex] = measure;

            if (isChorus) {
                return { song: { ...state.song, chorusMeasures: measures, updatedAt: Date.now() } };
            }
            return { song: { ...state.song, measures, updatedAt: Date.now() } };
        });
    },

    resetSong: () => {
        set({
            song: createNewSong(),
            cursor: { measureIndex: 0, beatIndex: 0, voice: 'soprano', verseNumber: 1, isChorus: false },
            mode: 'lyrics',
            currentVerseInput: 1,
            verseLyrics: { 1: '', 2: '', 3: '', 4: '' },
            chorusLyrics: '',
        });
    },

    setMode: (mode) => set({ mode }),
    setCurrentVerseInput: (verse) => set({ currentVerseInput: verse }),
    setVerseLyrics: (verse, lyrics) => set((state) => ({ verseLyrics: { ...state.verseLyrics, [verse]: lyrics } })),
    setChorusLyrics: (lyrics) => set({ chorusLyrics: lyrics }),
    setTitle: (title) => set((state) => ({ song: { ...state.song, title, updatedAt: Date.now() } })),
    setKeySignature: (key) => set((state) => ({ song: { ...state.song, keySignature: key, updatedAt: Date.now() } })),

    generateFromLyrics: () => {
        set((state) => {
            const { verseLyrics, chorusLyrics } = state;

            // Parse all verses
            const parsedVerses: { [v: number]: { syllables: string[], barAfterPositions: number[] } } = {};
            let maxSyllables = 0;
            let barPositions: number[] = [];

            for (let v = 1; v <= 4; v++) {
                const parsed = parseLyrics(verseLyrics[v] || '');
                parsedVerses[v] = parsed;
                maxSyllables = Math.max(maxSyllables, parsed.syllables.length);

                // Use bar positions from first verse with bars
                if (barPositions.length === 0 && parsed.barAfterPositions.length > 0) {
                    barPositions = parsed.barAfterPositions;
                }
            }

            if (maxSyllables === 0) return state;

            // Create beats - each syllable position becomes a beat
            const allBeats: Beat[] = [];
            for (let i = 0; i < maxSyllables; i++) {
                const beatLyrics: { [v: number]: string } = {};
                for (let v = 1; v <= 4; v++) {
                    const syllable = parsedVerses[v].syllables[i];
                    if (syllable) {
                        beatLyrics[v] = syllable;
                    }
                }
                const hasBarAfter = barPositions.includes(i);
                allBeats.push(createEmptyBeat(beatLyrics, hasBarAfter));
            }

            // Group beats into measures (4 beats per measure)
            const measures: Measure[] = [];
            for (let i = 0; i < allBeats.length; i += 4) {
                const measureBeats = allBeats.slice(i, i + 4);
                // Pad with empty beats if needed
                while (measureBeats.length < 4) {
                    measureBeats.push(createEmptyBeat({}, false));
                }
                measures.push({ beats: measureBeats });
            }

            // Create chorus measures
            const chorusMeasures: Measure[] = [];
            if (chorusLyrics.trim()) {
                const parsed = parseLyrics(chorusLyrics);
                const chorusBeats: Beat[] = [];

                for (let i = 0; i < parsed.syllables.length; i++) {
                    const hasBarAfter = parsed.barAfterPositions.includes(i);
                    chorusBeats.push(createEmptyBeat({ 0: parsed.syllables[i] }, hasBarAfter));
                }

                for (let i = 0; i < chorusBeats.length; i += 4) {
                    const measureBeats = chorusBeats.slice(i, i + 4);
                    while (measureBeats.length < 4) {
                        measureBeats.push(createEmptyBeat({}, false));
                    }
                    chorusMeasures.push({ beats: measureBeats });
                }
            }

            return {
                song: {
                    ...state.song,
                    measures: measures.length > 0 ? measures : [createEmptyMeasure()],
                    chorusMeasures,
                    hasChorus: chorusMeasures.length > 0,
                    updatedAt: Date.now()
                },
                cursor: { measureIndex: 0, beatIndex: 0, voice: 'soprano', verseNumber: 1, isChorus: false },
                mode: 'notes',
            };
        });
    },

    saveSong: async () => {
        const state = get();
        set({ isSaving: true });
        try {
            const existingData = await AsyncStorage.getItem(STORAGE_KEY);
            const songs: Song[] = existingData ? JSON.parse(existingData) : [];
            const songIndex = songs.findIndex(s => s.id === state.song.id);
            const updatedSong = { ...state.song, updatedAt: Date.now() };
            if (songIndex >= 0) songs[songIndex] = updatedSong;
            else songs.unshift(updatedSong);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
            set({ savedSongs: songs, song: updatedSong, isSaving: false });
        } catch (error) {
            set({ isSaving: false });
        }
    },

    loadSongs: async () => {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEY);
            set({ savedSongs: data ? JSON.parse(data) : [] });
        } catch (error) { }
    },

    loadSong: (id) => {
        const state = get();
        const song = state.savedSongs.find(s => s.id === id);
        if (song) {
            set({
                song: JSON.parse(JSON.stringify(song)),
                cursor: { measureIndex: 0, beatIndex: 0, voice: 'soprano', verseNumber: 1, isChorus: false },
                mode: 'notes',
            });
        }
    },

    deleteSong: async (id) => {
        try {
            const state = get();
            const songs = state.savedSongs.filter(s => s.id !== id);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
            set({ savedSongs: songs });
        } catch (error) { }
    },
}));
