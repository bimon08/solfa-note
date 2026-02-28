import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { Song } from '../store/songStore';
import { generateSongHTML, printSong, shareSongAsPDF } from '../utils/printUtils';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface PrintPreviewProps {
    visible: boolean;
    song: Song;
    onClose: () => void;
}

export const PrintPreview: React.FC<PrintPreviewProps> = ({ visible, song, onClose }) => {
    const [isLoading, setIsLoading] = useState(false);

    // Get the exact same HTML used for printing
    const printHtml = generateSongHTML(song, false);

    // Wrap it to force A4 page size and scale down
    const previewHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { box-sizing: border-box; }
        html, body {
          margin: 0;
          padding: 0;
          background: white;
        }
        .page {
          width: 210mm;
          height: 297mm;
          padding: 10mm;
          padding-left: 8mm;
          background: white;
          font-family: Arial, sans-serif;
        }
        h1 { font-size: 28px; margin: 0 0 5px 0; color: #1a1a1a; }
        .key { font-size: 18px; color: #2563eb; margin-bottom: 20px; font-weight: 500; }
        .section-title { font-size: 16px; font-weight: bold; color: #9333ea; margin: 20px 0 8px 0; }
        .section-title.chorus { color: #ea580c; }
        table { border-collapse: collapse; margin: 0 0 15px 0; width: 100%; font-size: 14px; }
        td { padding: 6px 4px; text-align: center; border: 1px solid #ccc; min-width: 40px; }
      </style>
    </head>
    <body>
      <div class="page">
        ${printHtml.replace(/<!DOCTYPE[\s\S]*?<body>/i, '').replace(/<\/body>[\s\S]*$/i, '')}
      </div>
    </body>
    </html>
  `;

    const handlePrint = async () => {
        try {
            setIsLoading(true);
            await printSong(song);
        } catch (error) {
            console.error('Print error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleShare = async () => {
        try {
            setIsLoading(true);
            await shareSongAsPDF(song);
        } catch (error) {
            console.error('Share error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // A4 ratio: 297mm / 210mm = 1.414
    const A4_RATIO = 297 / 210;
    const maxWidth = SCREEN_WIDTH - 48;
    const maxHeight = SCREEN_HEIGHT - 220;

    let previewWidth = maxWidth;
    let previewHeight = previewWidth * A4_RATIO;

    if (previewHeight > maxHeight) {
        previewHeight = maxHeight;
        previewWidth = previewHeight / A4_RATIO;
    }

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <View className="flex-1 bg-gray-800">
                {/* Header */}
                <View className="bg-gray-900 px-4 py-3 flex-row justify-between items-center">
                    <TouchableOpacity onPress={onClose} className="px-3 py-2">
                        <Text className="text-white font-medium text-base">← Back</Text>
                    </TouchableOpacity>
                    <Text className="text-base font-bold text-white">Preview</Text>
                    <View className="w-16" />
                </View>

                {/* A4 Preview - shows full page with proper proportions */}
                <View className="flex-1 items-center justify-center px-6">
                    <View
                        style={{
                            width: previewWidth,
                            height: previewHeight,
                            backgroundColor: 'white',
                            borderRadius: 4,
                            overflow: 'hidden',
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 8 },
                            shadowOpacity: 0.3,
                            shadowRadius: 16,
                            elevation: 12,
                        }}
                    >
                        <WebView
                            source={{ html: previewHtml }}
                            style={{ flex: 1 }}
                            scrollEnabled={false}
                            scalesPageToFit={true}
                            originWhitelist={['*']}
                        />
                    </View>
                </View>

                {/* Bottom buttons */}
                <View className="bg-gray-900 px-4 py-4">
                    <View className="flex-row gap-3">
                        <TouchableOpacity
                            onPress={handleShare}
                            className="flex-1 bg-gray-700 py-4 rounded-xl items-center justify-center"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text className="text-white font-semibold text-base">📤 Share PDF</Text>
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={handlePrint}
                            className="flex-1 bg-blue-500 py-4 rounded-xl items-center justify-center"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text className="text-white font-semibold text-base">🖨️ Print</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

export default PrintPreview;
