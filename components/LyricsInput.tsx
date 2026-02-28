import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useSongStore } from '../store/songStore';

const KEY_OPTIONS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SCREEN_WIDTH = Dimensions.get('window').width;
const INPUT_WIDTH = 55;

const parseV1Structure = (lyrics: string): { syllables: string[], barAfterPositions: number[] } => {
    const tokens = lyrics.trim().split(/\s+/).filter(s => s);
    const syllables: string[] = [];
    const barAfterPositions: number[] = [];

    for (let i = 0; i < tokens.length; i++) {
        if (tokens[i] === '|') {
            if (syllables.length > 0) {
                barAfterPositions.push(syllables.length - 1);
            }
        } else {
            syllables.push(tokens[i]);
        }
    }

    return { syllables, barAfterPositions };
};

const extractLyricsFromMeasures = (measures: any[], verseNum: number): string => {
    const syllables: string[] = [];
    const barPositions: number[] = [];

    let syllableIndex = 0;
    for (const measure of measures) {
        for (const beat of measure.beats) {
            const lyric = beat.lyrics[verseNum];
            if (lyric) {
                syllables.push(lyric);
                if (beat.hasBarAfter) {
                    barPositions.push(syllableIndex);
                }
                syllableIndex++;
            }
        }
    }

    let result = '';
    for (let i = 0; i < syllables.length; i++) {
        result += syllables[i];
        if (barPositions.includes(i)) {
            result += ' |';
        }
        if (i < syllables.length - 1) {
            result += ' ';
        }
    }

    return result;
};

export const LyricsInput: React.FC = () => {
    const {
        verseLyrics, setVerseLyrics, chorusLyrics, setChorusLyrics,
        generateFromLyrics, song, setTitle, setKeySignature,
        loadSongs, setMode, saveSong, isSaving
    } = useSongStore();

    const [titleInput, setTitleInput] = useState(song.title === 'Untitled Song' ? '' : song.title);
    const [selectedKey, setSelectedKey] = useState(song.keySignature.replace('Doh is ', '') || 'C');
    const [cursorPosition, setCursorPosition] = useState(0);

    // Refs for scroll views
    const scrollRefs = useRef<{ [key: number]: ScrollView | null }>({});

    useEffect(() => {
        if (song.measures.length > 0 && song.measures[0].beats.some((b: any) => Object.keys(b.lyrics).length > 0)) {
            for (let v = 1; v <= 4; v++) {
                const extracted = extractLyricsFromMeasures(song.measures, v);
                if (extracted && !verseLyrics[v]) {
                    setVerseLyrics(v, extracted);
                }
            }
            setTitleInput(song.title);
            setSelectedKey(song.keySignature.replace('Doh is ', '') || 'C');
        }
    }, []);

    const v1Structure = parseV1Structure(verseLyrics[1] || '');
    const hasV1Structure = v1Structure.syllables.length > 0;

    const [verseSyllablesInput, setVerseSyllablesInput] = useState<{ [v: number]: string[] }>(() => {
        const initial: { [v: number]: string[] } = { 2: [], 3: [], 4: [] };
        for (let v = 2; v <= 4; v++) {
            const lyrics = verseLyrics[v];
            if (lyrics) {
                const parsed = parseV1Structure(lyrics);
                initial[v] = parsed.syllables;
            }
        }
        return initial;
    });

    useEffect(() => {
        for (let v = 2; v <= 4; v++) {
            const lyrics = verseLyrics[v];
            if (lyrics) {
                const parsed = parseV1Structure(lyrics);
                setVerseSyllablesInput(prev => ({ ...prev, [v]: parsed.syllables }));
            }
        }
    }, [verseLyrics[2], verseLyrics[3], verseLyrics[4]]);

    const handleGenerate = () => {
        if (titleInput.trim()) setTitle(titleInput.trim());
        setKeySignature(`Doh is ${selectedKey}`);

        for (let v = 2; v <= 4; v++) {
            const syllables = verseSyllablesInput[v];
            if (syllables && syllables.some(s => s)) {
                let lyricsStr = '';
                for (let i = 0; i < v1Structure.syllables.length; i++) {
                    lyricsStr += (syllables[i] || '') + ' ';
                    if (v1Structure.barAfterPositions.includes(i)) {
                        lyricsStr += '| ';
                    }
                }
                setVerseLyrics(v, lyricsStr.trim());
            }
        }

        generateFromLyrics();
    };

    const handleOpenLibrary = async () => {
        await loadSongs();
        setMode('library');
    };

    const handleSyllableChange = (verse: number, index: number, value: string) => {
        setVerseSyllablesInput(prev => {
            const updated = { ...prev };
            if (!updated[verse]) updated[verse] = [];
            updated[verse] = [...updated[verse]];
            updated[verse][index] = value;
            return updated;
        });
    };

    // Scroll to center when input is focused
    const handleInputFocus = (verseNum: number, idx: number) => {
        const scrollView = scrollRefs.current[verseNum];
        if (scrollView) {
            const inputOffset = idx * (INPUT_WIDTH + 10); // approx width + margin
            const centerOffset = inputOffset - (SCREEN_WIDTH / 2) + (INPUT_WIDTH / 2);
            scrollView.scrollTo({ x: Math.max(0, centerOffset), animated: true });
        }
    };

    const totalSyllables = v1Structure.syllables.length +
        (chorusLyrics?.trim().split(/\s+/).filter(s => s && s !== '|').length || 0);

    const versesWithContent = [
        verseLyrics[1]?.trim() ? 1 : 0,
        verseSyllablesInput[2]?.some(s => s) ? 1 : 0,
        verseSyllablesInput[3]?.some(s => s) ? 1 : 0,
        verseSyllablesInput[4]?.some(s => s) ? 1 : 0,
    ].reduce((a, b) => a + b, 0);

    return (
        <ScrollView
            className="flex-1 bg-paper"
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
        >
            <View className="flex-row justify-between items-center mb-4">
                <Text className="text-xl font-bold text-ink">✏️ New Song</Text>
                <View className="flex-row gap-2">
                    <TouchableOpacity
                        onPress={saveSong}
                        className="bg-green-500 px-3 py-2 rounded-lg"
                        disabled={isSaving}
                    >
                        <Text className="text-white font-medium">{isSaving ? '...' : '💾 Save'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleOpenLibrary} className="bg-gray-200 px-3 py-2 rounded-lg">
                        <Text className="text-gray-700">📁</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Title */}
            <View className="mb-3">
                <Text className="text-sm font-medium text-gray-600 mb-1">Title</Text>
                <TextInput
                    className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-ink"
                    placeholder="Song title..."
                    value={titleInput}
                    onChangeText={setTitleInput}
                    autoCapitalize="words"
                />
            </View>

            {/* Key */}
            <View className="mb-3">
                <Text className="text-sm font-medium text-gray-600 mb-1">Doh is</Text>
                <View className="flex-row flex-wrap gap-1">
                    {KEY_OPTIONS.map((key) => (
                        <TouchableOpacity
                            key={key}
                            onPress={() => setSelectedKey(key)}
                            className={`px-3 py-2 rounded-lg ${selectedKey === key ? 'bg-blue-500' : 'bg-white border border-gray-300'}`}
                        >
                            <Text className={selectedKey === key ? 'text-white font-bold' : 'text-gray-700'}>{key}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Verse 1 - Always editable as text */}
            <View className="mb-3 bg-purple-50 p-3 rounded-lg border border-purple-200">
                <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-sm font-bold text-purple-700">Verse 1 (defines structure)</Text>
                    <TouchableOpacity
                        onPress={() => {
                            const text = verseLyrics[1] || '';
                            const before = text.slice(0, cursorPosition);
                            const after = text.slice(cursorPosition);
                            const newText = before + ' | ' + after;
                            setVerseLyrics(1, newText);
                            setCursorPosition(cursorPosition + 3);
                        }}
                        className="bg-purple-500 px-3 py-1 rounded-lg flex-row items-center"
                    >
                        <Text className="text-white font-bold text-lg mr-1">|</Text>
                        <Text className="text-white text-xs">Bar</Text>
                    </TouchableOpacity>
                </View>
                <Text className="text-xs text-purple-600 mb-2">Type syllables with spaces. Use | for bar lines.</Text>
                <TextInput
                    className="bg-white border border-purple-300 rounded-lg px-4 py-3 text-ink"
                    placeholder="Jing im khris | tan ha ka pyr thei..."
                    value={verseLyrics[1] || ''}
                    onChangeText={(text) => setVerseLyrics(1, text)}
                    onSelectionChange={(e) => setCursorPosition(e.nativeEvent.selection.start)}
                    multiline
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {hasV1Structure && (
                    <Text className="text-xs text-purple-600 mt-2">
                        ✓ {v1Structure.syllables.length} syllables, {v1Structure.barAfterPositions.length} bar lines
                    </Text>
                )}
            </View>

            {/* Verses 2, 3, 4 - Entire row is scrollable */}
            {hasV1Structure && (
                <>
                    {[2, 3, 4].map((verseNum) => (
                        <ScrollView
                            key={verseNum}
                            ref={ref => scrollRefs.current[verseNum] = ref}
                            horizontal
                            showsHorizontalScrollIndicator={true}
                            nestedScrollEnabled={true}
                            className="mb-3 bg-white rounded-lg border border-gray-200"
                            contentContainerStyle={{ minWidth: '100%' }}
                        >
                            <View className="p-3">
                                <Text className="text-sm font-bold text-gray-700 mb-2">Verse {verseNum}</Text>
                                <View className="flex-row items-center">
                                    {v1Structure.syllables.map((v1Syllable, idx) => (
                                        <React.Fragment key={idx}>
                                            <View className="items-center mx-1">
                                                <Text className="text-[9px] text-gray-400 mb-1">{v1Syllable}</Text>
                                                <TextInput
                                                    className="bg-gray-50 border border-gray-300 rounded px-2 py-2 text-center text-sm"
                                                    style={{ minWidth: 55, width: Math.max(55, v1Syllable.length * 10 + 25) }}
                                                    placeholder="..."
                                                    value={verseSyllablesInput[verseNum]?.[idx] || ''}
                                                    onChangeText={(text) => handleSyllableChange(verseNum, idx, text)}
                                                    onFocus={() => handleInputFocus(verseNum, idx)}
                                                    autoCapitalize="none"
                                                    autoCorrect={false}
                                                />
                                            </View>
                                            {v1Structure.barAfterPositions.includes(idx) && (
                                                <View className="mx-2 items-center">
                                                    <Text className="text-gray-600 font-bold text-xl">|</Text>
                                                </View>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </View>
                            </View>
                        </ScrollView>
                    ))}
                </>
            )}

            {/* Chorus */}
            <View className="mb-4 bg-orange-50 p-3 rounded-lg border border-orange-200">
                <Text className="text-sm font-bold text-orange-700 mb-2">Chorus (optional)</Text>
                <TextInput
                    className="bg-white border border-orange-300 rounded-lg px-4 py-2 text-ink"
                    placeholder="Chorus lyrics..."
                    value={chorusLyrics}
                    onChangeText={setChorusLyrics}
                    multiline
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            {/* Preview */}
            <View className="bg-gray-100 border border-gray-200 rounded-lg p-3 mb-4">
                <Text className="text-gray-700 text-sm font-medium">
                    {versesWithContent} verse{versesWithContent !== 1 ? 's' : ''}
                    {chorusLyrics?.trim() ? ' + chorus' : ''} • {totalSyllables} syllables
                </Text>
            </View>

            {/* Generate */}
            <TouchableOpacity
                onPress={handleGenerate}
                className={`py-4 rounded-lg items-center ${hasV1Structure ? 'bg-blue-500' : 'bg-gray-300'}`}
                disabled={!hasV1Structure}
            >
                <Text className={`text-lg font-semibold ${hasV1Structure ? 'text-white' : 'text-gray-500'}`}>
                    Generate Score →
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
};

export default LyricsInput;
