import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSongStore } from '../store/songStore';
import { MeasureComponent } from './MeasureComponent';

export const ScoreView: React.FC = () => {
    const { song, saveSong, isSaving, setMode, resetSong } = useSongStore();

    return (
        <View className="flex-1 bg-paper">
            {/* Header */}
            <View className="px-4 py-2 bg-white border-b border-gray-200">
                <View className="flex-row justify-between items-center">
                    <View className="flex-1">
                        <Text className="text-base font-bold text-ink" numberOfLines={1}>{song.title}</Text>
                        <Text className="text-sm text-blue-600 font-medium">{song.keySignature}</Text>
                    </View>
                    <View className="flex-row gap-2">
                        <TouchableOpacity onPress={() => setMode('sing')} className="bg-purple-100 px-3 py-2 rounded-lg">
                            <Text className="text-lg">▶</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setMode('lyrics')} className="bg-gray-200 px-3 py-2 rounded-lg">
                            <Text className="text-lg">📝</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={resetSong} className="bg-red-100 px-3 py-2 rounded-lg">
                            <Text className="text-lg">➕</Text>
                        </TouchableOpacity>
                        {isSaving ? (
                            <View className="px-3 py-2"><ActivityIndicator size="small" color="#22c55e" /></View>
                        ) : (
                            <TouchableOpacity onPress={saveSong} className="bg-green-500 px-3 py-2 rounded-lg">
                                <Text className="text-lg">💾</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {/* Score - one continuous horizontal row */}
            <View className="flex-1 p-2">
                <View className="mb-2">
                    <Text className="text-xs font-bold text-purple-600 mb-1 ml-1">Verses</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={true}
                        className="bg-white rounded-lg border border-gray-200"
                    >
                        {song.measures.map((_, measureIndex) => (
                            <MeasureComponent
                                key={measureIndex}
                                measureIndex={measureIndex}
                                isChorus={false}
                                isLast={measureIndex === song.measures.length - 1}
                            />
                        ))}
                    </ScrollView>
                </View>

                {/* Chorus */}
                {song.hasChorus && song.chorusMeasures.length > 0 && (
                    <View className="mb-2">
                        <Text className="text-xs font-bold text-orange-600 mb-1 ml-1">Chorus</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={true}
                            className="bg-orange-50 rounded-lg border border-orange-200"
                        >
                            {song.chorusMeasures.map((_, measureIndex) => (
                                <MeasureComponent
                                    key={measureIndex}
                                    measureIndex={measureIndex}
                                    isChorus={true}
                                    isLast={measureIndex === song.chorusMeasures.length - 1}
                                />
                            ))}
                        </ScrollView>
                    </View>
                )}
            </View>
        </View>
    );
};

export default ScoreView;
