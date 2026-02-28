import React from 'react';
import { View, Text } from 'react-native';
import { Beat as BeatType, VoiceType } from '../store/songStore';
import { SolfaText } from './SolfaText';

interface VoiceRowProps {
    voiceType: VoiceType;
    label: string;
    beats: BeatType[];
    measureIndex: number;
    activeBeatIndex: number;
    activeVoice: VoiceType;
    activeMeasureIndex: number;
}

export const VoiceRow: React.FC<VoiceRowProps> = ({
    voiceType,
    label,
    beats,
    measureIndex,
    activeBeatIndex,
    activeVoice,
    activeMeasureIndex,
}) => {
    return (
        <View className="flex-row items-center py-[2px]">
            {/* Voice label */}
            <Text className="w-4 text-[10px] font-semibold text-gray-500">{label}</Text>

            {/* Beats */}
            <View className="flex-1 flex-row">
                {beats.map((beat, beatIndex) => {
                    const isActive =
                        measureIndex === activeMeasureIndex &&
                        beatIndex === activeBeatIndex &&
                        voiceType === activeVoice;

                    return (
                        <View
                            key={beatIndex}
                            className={`flex-1 min-h-[22px] px-1 justify-center items-center rounded ${isActive ? 'bg-blue-100 border border-blue-400' : 'bg-transparent'
                                }`}
                        >
                            <SolfaText text={beat.voices[voiceType]} />
                        </View>
                    );
                })}
            </View>
        </View>
    );
};

export default VoiceRow;
