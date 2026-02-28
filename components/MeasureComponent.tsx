import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Beat as BeatType, VoiceType, useSongStore } from '../store/songStore';
import { SolfaText } from './SolfaText';

interface MeasureComponentProps {
    measureIndex: number;
    isChorus: boolean;
    isLast: boolean;
}

export const MeasureComponent: React.FC<MeasureComponentProps> = ({
    measureIndex,
    isChorus,
    isLast,
}) => {
    const { song, cursor, setCursor, setActiveVoice } = useSongStore();
    const measures = isChorus ? song.chorusMeasures : song.measures;
    const measure = measures[measureIndex];

    if (!measure) return null;

    const voiceRows: { type: VoiceType; label: string }[] = [
        { type: 'soprano', label: 'S' },
        { type: 'alto', label: 'A' },
        { type: 'tenor', label: 'T' },
        { type: 'bass', label: 'B' },
    ];

    // Always show same verses across all measures for consistent height
    const allVersesInSong = isChorus
        ? [0]
        : [1, 2, 3, 4].filter(v =>
            measures.some(m => m.beats.some(beat => beat.lyrics[v]))
        );
    const versesToShow = allVersesInSong.length > 0 ? allVersesInSong : [1];

    // Sizes - made bigger
    const cellWidth = 60;
    const cellHeight = 28;
    const dividerHeight = 10;
    const versesHeight = versesToShow.length * (cellHeight + 2);
    const satbHeight = 4 * (cellHeight + 2);
    const totalBarHeight = versesHeight + dividerHeight + satbHeight;

    const handleCellPress = (beatIndex: number, voice: VoiceType | 'lyrics', verseNumber: number = 1) => {
        setCursor({ measureIndex, beatIndex, verseNumber, isChorus });
        setActiveVoice(voice);
    };

    // Only show labels on first measure
    const showLabels = measureIndex === 0;

    return (
        <View className="flex-row">
            {/* Labels column - only on first measure */}
            {showLabels && (
                <View className="w-6 bg-white pt-2 pl-1">
                    {/* SATB labels first */}
                    {voiceRows.map(({ label }) => (
                        <View key={label} style={{ height: cellHeight + 2 }} className="justify-center">
                            <Text className="text-[10px] font-bold text-gray-500">{label}</Text>
                        </View>
                    ))}
                    <View style={{ height: dividerHeight }} />
                    {/* Verse labels */}
                    {versesToShow.map((v) => (
                        <View key={`v-${v}`} style={{ height: cellHeight + 2 }} className="justify-center">
                            <Text className="text-[10px] font-bold text-purple-600">{isChorus ? 'C' : v}</Text>
                        </View>
                    ))}
                </View>
            )}

            {/* Beats */}
            <View className="flex-row bg-white pt-2 pb-1">
                {measure.beats.map((beat, bi) => (
                    <React.Fragment key={bi}>
                        {/* Beat column */}
                        <View>
                            {/* SATB rows first */}
                            {voiceRows.map(({ type }) => {
                                const isActive = cursor.measureIndex === measureIndex &&
                                    cursor.beatIndex === bi &&
                                    cursor.voice === type &&
                                    cursor.isChorus === isChorus;
                                const content = beat.voices[type];

                                return (
                                    <TouchableOpacity
                                        key={type}
                                        onPress={() => handleCellPress(bi, type)}
                                        style={{ width: cellWidth, height: cellHeight }}
                                        className={`mx-[1px] mb-[2px] justify-center items-center rounded ${isActive ? 'bg-blue-200 border border-blue-500' : 'bg-gray-50'}`}
                                        activeOpacity={0.7}
                                    >
                                        {content ? (
                                            <SolfaText text={content} />
                                        ) : (
                                            <Text className="text-gray-300 text-[10px]">·</Text>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}

                            {/* Divider space */}
                            <View style={{ height: dividerHeight }} className="border-b border-gray-200" />

                            {/* Verse lyrics below */}
                            {versesToShow.map((verseNum) => {
                                const isActive = cursor.measureIndex === measureIndex &&
                                    cursor.beatIndex === bi &&
                                    cursor.voice === 'lyrics' &&
                                    cursor.verseNumber === verseNum &&
                                    cursor.isChorus === isChorus;
                                const content = beat.lyrics[verseNum] || '';

                                return (
                                    <TouchableOpacity
                                        key={`v-${verseNum}`}
                                        onPress={() => handleCellPress(bi, 'lyrics', verseNum)}
                                        style={{ width: cellWidth, height: cellHeight }}
                                        className={`mx-[1px] mb-[2px] justify-center items-center rounded ${isActive ? 'bg-green-200 border border-green-500' : 'bg-green-50'}`}
                                        activeOpacity={0.7}
                                    >
                                        <Text className="text-[11px] font-medium text-gray-800" numberOfLines={1}>
                                            {content || '·'}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Bar line after this beat */}
                        {beat.hasBarAfter && (
                            <View className="w-[8px] justify-center items-center">
                                <View
                                    className="w-[2px] bg-gray-800 rounded-full"
                                    style={{ height: totalBarHeight }}
                                />
                            </View>
                        )}
                    </React.Fragment>
                ))}
            </View>
        </View>
    );
};

export default MeasureComponent;
