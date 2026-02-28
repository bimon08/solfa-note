import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useSongStore } from '../store/songStore';

export const Library: React.FC = () => {
    const { savedSongs, loadSongs, loadSong, deleteSong, resetSong, setMode } = useSongStore();

    useEffect(() => {
        loadSongs();
    }, []);

    const handleOpenSong = (id: string) => {
        loadSong(id);
        setMode('sing'); // Open in sing mode (read-only)
    };

    const handleDeleteSong = (id: string, title: string) => {
        Alert.alert(
            'Delete Song',
            `Are you sure you want to delete "${title}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteSong(id) },
            ]
        );
    };

    const handleNewSong = () => {
        resetSong();
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    // Count verses in a song
    const getVerseCount = (song: any) => {
        const versesWithContent = [1, 2, 3, 4].filter(v =>
            song.measures?.some((m: any) => m.beats?.some((b: any) => b.lyrics?.[v]))
        );
        return versesWithContent.length || 1;
    };

    return (
        <View className="flex-1 bg-paper">
            <View className="px-4 py-3 bg-white border-b border-gray-200 flex-row justify-between items-center">
                <Text className="text-lg font-bold text-ink">🎵 My Songs</Text>
                <TouchableOpacity onPress={handleNewSong} className="bg-blue-500 px-4 py-2 rounded-lg">
                    <Text className="text-white font-medium">+ New Song</Text>
                </TouchableOpacity>
            </View>

            <ScrollView className="flex-1 p-4">
                {savedSongs.length === 0 ? (
                    <View className="items-center py-12">
                        <Text className="text-6xl mb-4">🎵</Text>
                        <Text className="text-gray-500 text-center">No saved songs yet.</Text>
                        <Text className="text-gray-400 text-center text-sm mt-1">
                            Create a new song and tap 💾 to save it.
                        </Text>
                    </View>
                ) : (
                    savedSongs.map((song) => (
                        <TouchableOpacity
                            key={song.id}
                            onPress={() => handleOpenSong(song.id)}
                            onLongPress={() => handleDeleteSong(song.id, song.title)}
                            className="bg-white rounded-lg border border-gray-200 p-4 mb-3 shadow-sm"
                        >
                            <View className="flex-row justify-between items-start">
                                <View className="flex-1">
                                    <Text className="text-base font-semibold text-ink">{song.title}</Text>
                                    <Text className="text-sm text-blue-600 mt-1">{song.keySignature}</Text>
                                    <Text className="text-xs text-gray-400 mt-1">
                                        {getVerseCount(song)} verse{getVerseCount(song) !== 1 ? 's' : ''} • Updated {formatDate(song.updatedAt)}
                                    </Text>
                                </View>
                                <View className="flex-row items-center">
                                    <Text className="text-2xl mr-2">▶️</Text>
                                    <TouchableOpacity
                                        onPress={() => handleDeleteSong(song.id, song.title)}
                                        className="p-2"
                                    >
                                        <Text className="text-red-400 text-lg">🗑️</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </View>
    );
};

export default Library;
