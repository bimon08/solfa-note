import React from 'react';
import { Text } from 'react-native';

interface SolfaTextProps {
    text: string;
}

export const SolfaText: React.FC<SolfaTextProps> = ({ text }) => {
    // Just display the text as-is, no transformation
    return (
        <Text style={{ fontSize: 11, fontWeight: '500', color: '#1a1a1a' }}>
            {text}
        </Text>
    );
};

export default SolfaText;
