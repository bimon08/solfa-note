import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, Platform, Linking } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Song } from '../store/songStore';
import { generateSongHTML } from '../utils/printUtils';

interface PDFPreviewProps {
    song: Song;
}

export const usePDFPreview = () => {
    const [isGenerating, setIsGenerating] = useState(false);

    const openPDFPreview = async (song: Song) => {
        try {
            setIsGenerating(true);

            // Generate the PDF
            const html = generateSongHTML(song, false);
            const { uri } = await Print.printToFileAsync({ html });

            // Open with system viewer via sharing (works on both Android & iOS)
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: 'application/pdf',
                    dialogTitle: `Preview: ${song.title}`,
                    UTI: 'com.adobe.pdf',
                });
            } else {
                Alert.alert('Error', 'Sharing is not available on this device');
            }

            // Clean up temp file after a delay (give time for viewer to load)
            setTimeout(async () => {
                try {
                    await FileSystem.deleteAsync(uri, { idempotent: true });
                } catch (e) {
                    // Ignore cleanup errors
                }
            }, 5000);

        } catch (error) {
            console.error('PDF preview error:', error);
            Alert.alert('Error', 'Could not generate PDF preview');
        } finally {
            setIsGenerating(false);
        }
    };

    return { openPDFPreview, isGenerating };
};

export default usePDFPreview;
