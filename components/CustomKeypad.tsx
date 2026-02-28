import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSongStore, VoiceType } from '../store/songStore';

interface KeyButtonProps {
    label: string;
    onPress: () => void;
    variant?: 'note' | 'accent' | 'action' | 'voice' | 'voiceActive' | 'bar';
    disabled?: boolean;
}

const KeyButton: React.FC<KeyButtonProps> = ({ label, onPress, variant = 'note', disabled = false }) => {
    const styles: Record<string, { bg: string; text: string }> = {
        note: { bg: 'bg-white border-gray-300', text: 'text-ink' },
        accent: { bg: 'bg-amber-100 border-amber-400', text: 'text-amber-800' },
        action: { bg: 'bg-gray-200 border-gray-400', text: 'text-gray-700' },
        voice: { bg: 'bg-gray-100 border-gray-300', text: 'text-gray-600' },
        voiceActive: { bg: 'bg-blue-500 border-blue-600', text: 'text-white' },
        bar: { bg: 'bg-purple-100 border-purple-400', text: 'text-purple-800' },
    };

    const { bg, text } = styles[variant];

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            className={`flex-1 h-12 mx-1 justify-center items-center rounded-xl border ${bg} ${disabled ? 'opacity-40' : ''}`}
            activeOpacity={0.7}
        >
            <Text className={`text-lg font-semibold ${text}`}>{label}</Text>
        </TouchableOpacity>
    );
};

export const CustomKeypad: React.FC = () => {
    const {
        cursor,
        addCharacter,
        deleteCharacter,
        advanceToNextBeat,
        goToPreviousBeat,
        setActiveVoice,
        undo,
        redo,
        canUndo,
        canRedo,
        pushHistory,
        toggleBarLine,
        toggleDoubleBar,
    } = useSongStore();

    const notes = ['d', 'r', 'm', 'f', 's', 'l', 't'];
    const voiceButtons: { type: VoiceType; label: string }[] = [
        { type: 'soprano', label: 'S' },
        { type: 'alto', label: 'A' },
        { type: 'tenor', label: 'T' },
        { type: 'bass', label: 'B' },
    ];

    const handleAddChar = (char: string) => {
        pushHistory();
        addCharacter(char);
    };

    const handleDelete = () => {
        pushHistory();
        deleteCharacter();
    };

    const handleToggleBar = () => {
        pushHistory();
        toggleBarLine();
    };

    const handleToggleDoubleBar = () => {
        pushHistory();
        toggleDoubleBar();
    };

    return (
        <View className="bg-gray-100 border-t border-gray-300 pt-3 pb-4 px-3">
            {/* Voice selector row */}
            <View className="flex-row mb-3">
                {voiceButtons.map(({ type, label }) => (
                    <KeyButton
                        key={type}
                        label={label}
                        onPress={() => setActiveVoice(type)}
                        variant={cursor.voice === type ? 'voiceActive' : 'voice'}
                    />
                ))}
            </View>

            {/* Notes row */}
            <View className="flex-row mb-3">
                {notes.map((note) => (
                    <KeyButton key={note} label={note} onPress={() => handleAddChar(note)} variant="note" />
                ))}
            </View>

            {/* Modifiers row */}
            <View className="flex-row mb-3">
                <KeyButton label="'" onPress={() => handleAddChar("'")} variant="accent" />
                <KeyButton label="¹" onPress={() => handleAddChar('¹')} variant="accent" />
                <KeyButton label="," onPress={() => handleAddChar(',')} variant="accent" />
                <KeyButton label="₁" onPress={() => handleAddChar('₁')} variant="accent" />
                <KeyButton label=":" onPress={() => handleAddChar(':')} variant="note" />
                <KeyButton label="." onPress={() => handleAddChar('.')} variant="note" />
                <KeyButton label="-" onPress={() => handleAddChar('-')} variant="note" />
            </View>

            {/* Bar lines + Navigation row */}
            <View className="flex-row mb-3">
                <KeyButton label="|" onPress={handleToggleBar} variant="bar" />
                <KeyButton label="||" onPress={handleToggleDoubleBar} variant="bar" />
                <KeyButton label="◀" onPress={goToPreviousBeat} variant="action" />
                <KeyButton label="⌫" onPress={handleDelete} variant="action" />
                <KeyButton label="▶" onPress={advanceToNextBeat} variant="action" />
            </View>

            {/* Undo/Redo row */}
            <View className="flex-row">
                <KeyButton label="↩ Undo" onPress={undo} variant="action" disabled={!canUndo} />
                <KeyButton label="↪ Redo" onPress={redo} variant="action" disabled={!canRedo} />
            </View>
        </View>
    );
};

export default CustomKeypad;
