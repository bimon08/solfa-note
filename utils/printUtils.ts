import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Song } from '../store/songStore';

const BEATS_PER_ROW = 15; // Break after 15 syllables per row for A4

export const generateSongHTML = (song: Song, forPreview = false): string => {
  const scale = forPreview ? 0.6 : 1; // Scale down for preview
  const voiceLabels = ['S', 'A', 'T', 'B'];
  const voiceKeys = ['soprano', 'alto', 'tenor', 'bass'] as const;

  // Get verses that have lyrics
  const versesWithLyrics = [1, 2, 3, 4].filter(v =>
    song.measures.some(m => m.beats.some(beat => beat.lyrics[v]))
  );
  const versesToShow = versesWithLyrics.length > 0 ? versesWithLyrics : [1];

  // Flatten all beats
  const allBeats = song.measures.flatMap(measure => measure.beats);

  // Chunk beats into rows
  const chunkBeats = (beats: typeof allBeats, size: number) => {
    const chunks = [];
    for (let i = 0; i < beats.length; i += size) {
      chunks.push(beats.slice(i, i + size));
    }
    return chunks;
  };

  const generateScoreTable = (beats: typeof allBeats, isChorus = false, isLastRow = false) => {
    const rows = chunkBeats(beats, BEATS_PER_ROW);
    let html = '';

    rows.forEach((rowBeats, rowIndex) => {
      const isLastRowInSection = rowIndex === rows.length - 1;
      html += '<table style="border-collapse: collapse; margin: 0 0 20px 0; width: 100%;">';

      // SATB rows with curly brace on left only
      for (let i = 0; i < voiceKeys.length; i++) {
        const voice = voiceKeys[i];
        html += '<tr>';
        // Add curly brace on left (spans all 4 SATB rows)
        if (i === 0) {
          html += `<td rowspan="4" style="font-size: 48px; font-weight: 100; color: #333; padding: 0 6px 0 0; vertical-align: middle; font-family: serif;">{</td>`;
        }
        html += `<td style="padding: 6px 8px; font-weight: bold; color: #666; border: 1px solid #ccc; background: #f5f5f5; width: 25px;">${voice[0].toUpperCase()}</td>`;
        for (let j = 0; j < rowBeats.length; j++) {
          const beat = rowBeats[j];
          const hasBar = beat.hasBarAfter;
          const hasDoubleBar = beat.hasDoubleBarAfter;
          // Bar styles: double bar || takes priority, then single bar |
          const barStyle = hasDoubleBar ? 'border-right: 4px double #333;' : (hasBar ? 'border-right: 3px solid #333;' : '');
          html += `<td style="padding: 6px 4px; text-align: center; border: 1px solid #ccc; min-width: 40px; font-size: 13px; ${barStyle}">${beat.voices[voice] || '·'}</td>`;
        }
        html += '</tr>';
      }

      // Empty row as divider
      html += '<tr><td></td><td colspan="' + (rowBeats.length + 1) + '" style="height: 4px; background: #eee; border: none;"></td></tr>';

      // Lyrics rows
      const lyricsVerses = isChorus ? [0] : versesToShow;
      for (const v of lyricsVerses) {
        html += '<tr>';
        html += '<td></td>'; // Empty cell for brace column
        html += `<td style="padding: 6px 8px; font-weight: bold; color: #9333ea; border: 1px solid #ccc; background: #faf5ff;">${isChorus ? 'C' : v}</td>`;
        for (let j = 0; j < rowBeats.length; j++) {
          const beat = rowBeats[j];
          const hasBar = beat.hasBarAfter;
          const hasDoubleBar = beat.hasDoubleBarAfter;
          const barStyle = hasDoubleBar ? 'border-right: 4px double #333;' : (hasBar ? 'border-right: 3px solid #333;' : '');
          html += `<td style="padding: 6px 4px; text-align: center; border: 1px solid #ccc; background: #f0fdf4; font-size: 13px; ${barStyle}">${beat.lyrics[v] || '·'}</td>`;
        }
        html += '</tr>';
      }

      html += '</table>';
    });

    return html;
  };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @page { size: A4; margin: 15mm; }
        * { box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          padding: 10px;
          margin: 0;
          font-size: 14px;
          ${forPreview ? `transform: scale(${scale}); transform-origin: top left; width: ${100 / scale}%;` : ''}
        }
        h1 { 
          font-size: 28px; 
          margin: 0 0 5px 0;
          color: #1a1a1a;
        }
        .key { 
          font-size: 18px; 
          color: #2563eb;
          margin-bottom: 25px;
          font-weight: 500;
        }
        .section-title {
          font-size: 16px;
          font-weight: bold;
          color: #9333ea;
          margin: 25px 0 10px 0;
        }
        .section-title.chorus {
          color: #ea580c;
        }
        table {
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <h1>${song.title}</h1>
      <div class="key">${song.keySignature}</div>
      
      <div class="section-title">Verses</div>
      ${generateScoreTable(allBeats, false, !song.hasChorus || song.chorusMeasures.length === 0)}
      
      ${song.hasChorus && song.chorusMeasures.length > 0 ? `
        <div class="section-title chorus">Chorus</div>
        ${generateScoreTable(song.chorusMeasures.flatMap(m => m.beats), true, true)}
      ` : ''}
    </body>
    </html>
  `;

  return html;
};

export const printSong = async (song: Song): Promise<void> => {
  try {
    const html = generateSongHTML(song);
    await Print.printAsync({ html });
  } catch (error) {
    console.error('Print error:', error);
    throw error;
  }
};

export const shareSongAsPDF = async (song: Song): Promise<void> => {
  try {
    const html = generateSongHTML(song);
    const { uri } = await Print.printToFileAsync({ html });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Share ${song.title}`,
        UTI: 'com.adobe.pdf',
      });
    }
  } catch (error) {
    console.error('Share error:', error);
    throw error;
  }
};
