import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSongStore } from '../store/songStore';
import { shareSongAsPDF, printSong } from '../utils/printUtils';

export const SingView: React.FC = () => {
    const { song, setMode, loadSongs } = useSongStore();
    const [isExporting, setIsExporting] = useState(false);

    const voiceLabels = ['S', 'A', 'T', 'B'];
    const voiceKeys = ['soprano', 'alto', 'tenor', 'bass'] as const;

    // Get verses that have lyrics
    const versesWithLyrics = [1, 2, 3, 4].filter(v =>
        song.measures.some(m => m.beats.some(beat => beat.lyrics[v]))
    );
    const versesToShow = versesWithLyrics.length > 0 ? versesWithLyrics : [1];

    // Flatten all beats into one continuous row
    const allBeats = song.measures.flatMap((measure, mi) =>
        measure.beats.map((beat, bi) => ({ beat, measureIndex: mi, beatIndex: bi }))
    );

    const handleBack = async () => {
        await loadSongs();
        setMode('library');
    };

    const handleSharePDF = async () => {
        try {
            setIsExporting(true);
            await shareSongAsPDF(song);
        } catch (error) {
            Alert.alert('Error', 'Could not export PDF');
        } finally {
            setIsExporting(false);
        }
    };

    const handlePrint = async () => {
        try {
            setIsExporting(true);
            await printSong(song); // Opens system print dialog with preview
        } catch (error) {
            Alert.alert('Error', 'Could not open print');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <View className="flex-1 bg-paper">
            {/* Header */}
            <View className="px-4 py-3 bg-white border-b border-gray-200">
                <View className="flex-row justify-between items-center">
                    <TouchableOpacity onPress={handleBack} className="bg-gray-200 px-3 py-2 rounded-lg">
                        <Text className="text-lg">🏠</Text>
                    </TouchableOpacity>
                    <View className="flex-1 items-center mx-2">
                        <Text className="text-base font-bold text-ink" numberOfLines={1}>{song.title}</Text>
                        <Text className="text-xs text-blue-600 font-medium">{song.keySignature}</Text>
                    </View>
                    <View className="flex-row gap-2">
                        {isExporting ? (
                            <View className="px-3 py-2"><ActivityIndicator size="small" /></View>
                        ) : (
                            <>
                                <TouchableOpacity onPress={handleSharePDF} className="bg-green-500 px-3 py-2 rounded-lg">
                                    <Text className="text-lg">📤</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={handlePrint} className="bg-orange-500 px-3 py-2 rounded-lg">
                                    <Text className="text-lg">🖨️</Text>
                                </TouchableOpacity>
                            </>
                        )}
                        <TouchableOpacity onPress={() => setMode('notes')} className="bg-blue-500 px-3 py-2 rounded-lg">
                            <Text className="text-lg">📝</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Score - One continuous horizontal row */}
            <ScrollView className="flex-1" contentContainerStyle={{ padding: 12 }}>
                <View className="mb-4">
                    <Text className="text-sm font-bold text-purple-600 mb-2">Verses</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                        <View className="bg-white rounded-lg border border-gray-200 p-3 flex-row">
                            {/* Labels column */}
                            <View className="mr-1">
                                {voiceLabels.map((label) => (
                                    <View key={label} className="h-8 justify-center">
                                        <Text className="text-xs font-bold text-gray-500">{label}</Text>
                                    </View>
                                ))}
                                <View className="h-2" />
                                {versesToShow.map((v) => (
                                    <View key={v} className="h-8 justify-center">
                                        <Text className="text-xs font-bold text-purple-600">{v}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* All beats in one row */}
                            {allBeats.map(({ beat, measureIndex, beatIndex }) => (
                                <React.Fragment key={`${measureIndex}-${beatIndex}`}>
                                    <View>
                                        {/* SATB rows */}
                                        {voiceKeys.map((voice) => (
                                            <View key={voice} className="w-14 h-8 mx-0.5 mb-0.5 bg-gray-50 rounded justify-center items-center">
                                                <Text className="text-sm font-medium text-ink">
                                                    {beat.voices[voice] || '·'}
                                                </Text>
                                            </View>
                                        ))}
                                        {/* Divider */}
                                        <View className="h-2 border-b border-gray-200" />
                                        {/* Lyrics */}
                                        {versesToShow.map((v) => (
                                            <View key={v} className="w-14 h-8 mx-0.5 mb-0.5 bg-green-50 rounded justify-center items-center">
                                                <Text className="text-sm font-medium text-gray-800" numberOfLines={1}>
                                                    {beat.lyrics[v] || '·'}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                    {/* Bar line */}
                                    {beat.hasBarAfter && (
                                        <View className="w-1 mx-1 bg-gray-800 rounded-full" style={{ alignSelf: 'stretch' }} />
                                    )}
                                </React.Fragment>
                            ))}
                        </View>
                    </ScrollView>
                </View>

                {/* Chorus Section */}
                {song.hasChorus && song.chorusMeasures.length > 0 && (
                    <View className="mb-4">
                        <Text className="text-sm font-bold text-orange-600 mb-2">Chorus</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                            <View className="bg-orange-50 rounded-lg border border-orange-200 p-3 flex-row">
                                {/* Labels */}
                                <View className="mr-1">
                                    {voiceLabels.map((label) => (
                                        <View key={label} className="h-8 justify-center">
                                            <Text className="text-xs font-bold text-gray-500">{label}</Text>
                                        </View>
                                    ))}
                                    <View className="h-2" />
                                    <View className="h-8 justify-center">
                                        <Text className="text-xs font-bold text-orange-600">C</Text>
                                    </View>
                                </View>

                                {/* Chorus beats */}
                                {song.chorusMeasures.flatMap((measure, mi) =>
                                    measure.beats.map((beat, bi) => (
                                        <React.Fragment key={`${mi}-${bi}`}>
                                            <View>
                                                {voiceKeys.map((voice) => (
                                                    <View key={voice} className="w-14 h-8 mx-0.5 mb-0.5 bg-orange-100 rounded justify-center items-center">
                                                        <Text className="text-sm font-medium text-ink">
                                                            {beat.voices[voice] || '·'}
                                                        </Text>
                                                    </View>
                                                ))}
                                                <View className="h-2" />
                                                <View className="w-14 h-8 mx-0.5 mb-0.5 bg-orange-100 rounded justify-center items-center">
                                                    <Text className="text-sm font-medium text-gray-800">
                                                        {beat.lyrics[0] || '·'}
                                                    </Text>
                                                </View>
                                            </View>
                                            {beat.hasBarAfter && (
                                                <View className="w-1 mx-1 bg-gray-800 rounded-full" style={{ alignSelf: 'stretch' }} />
                                            )}
                                        </React.Fragment>
                                    ))
                                )}
                            </View>
                        </ScrollView>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

export default SingView;
