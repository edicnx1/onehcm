// Script to analyze design screenshots for AI reference

import fs from 'fs';
import path from 'path';

const screenshotsDir = path.join(process.cwd(), 'public', 'design', 'screenshots');

function analyzeScreenshots() {
  console.log('Analyzing design screenshots...');
  
  // Read screenshots directory
  const files = fs.readdirSync(screenshotsDir);
  
  console.log(`Found ${files.length} screenshot files`);
  
  // Generate index for AI reference
  const index = files.map(file => ({
    file,
    path: path.join(screenshotsDir, file),
    type: path.extname(file)
  }));
  
  console.log('Screenshot analysis complete');
}

analyzeScreenshots();
