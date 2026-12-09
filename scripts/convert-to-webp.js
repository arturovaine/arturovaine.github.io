#!/usr/bin/env node

/**
 * WebP Conversion Utility
 * 
 * This script helps convert images to WebP format for better performance.
 * 
 * Requirements:
 * - Install sharp: npm install sharp
 * 
 * Usage:
 * - node scripts/convert-to-webp.js
 */

import sharp from 'sharp';
import { readdir, stat } from 'fs/promises';
import { join, extname, dirname, basename } from 'path';
import { existsSync } from 'fs';

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
const ASSET_DIRS = [
  'public/src/assets/images',
  'public/src/assets/thumbs'
];

async function convertToWebP(inputPath, outputPath) {
  try {
    await sharp(inputPath)
      .webp({ quality: 85, effort: 6 })
      .toFile(outputPath);
    
    console.log(`✅ Converted: ${inputPath} → ${outputPath}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to convert ${inputPath}:`, error.message);
    return false;
  }
}

async function processDirectory(dirPath) {
  try {
    const entries = await readdir(dirPath);
    let convertedCount = 0;
    
    for (const entry of entries) {
      const fullPath = join(dirPath, entry);
      const stats = await stat(fullPath);
      
      if (stats.isDirectory()) {
        const subDirCount = await processDirectory(fullPath);
        convertedCount += subDirCount;
      } else if (stats.isFile()) {
        const ext = extname(entry).toLowerCase();
        
        if (IMAGE_EXTENSIONS.includes(ext)) {
          const webpPath = join(dirname(fullPath), basename(entry, ext) + '.webp');
          
          // Only convert if WebP doesn't exist or is older
          if (!existsSync(webpPath) || (await stat(webpPath)).mtime < stats.mtime) {
            const success = await convertToWebP(fullPath, webpPath);
            if (success) convertedCount++;
          } else {
            console.log(`⏭️  Skipping (WebP exists): ${fullPath}`);
          }
        }
      }
    }
    
    return convertedCount;
  } catch (error) {
    console.error(`Error processing directory ${dirPath}:`, error.message);
    return 0;
  }
}

async function main() {
  console.log('🚀 Starting WebP conversion...\n');
  
  // Check if sharp is available
  try {
    await import('sharp');
  } catch (error) {
    console.error('❌ Sharp is required but not installed. Run: npm install sharp');
    process.exit(1);
  }
  
  let totalConverted = 0;
  
  for (const dir of ASSET_DIRS) {
    if (existsSync(dir)) {
      console.log(`📁 Processing directory: ${dir}`);
      const count = await processDirectory(dir);
      totalConverted += count;
      console.log(`✅ Converted ${count} images in ${dir}\n`);
    } else {
      console.log(`⚠️  Directory not found: ${dir}\n`);
    }
  }
  
  console.log(`🎉 Conversion complete! Total images converted: ${totalConverted}`);
  
  if (totalConverted > 0) {
    console.log('\n📋 Next steps:');
    console.log('1. Update image references in your components to use WebP format');
    console.log('2. Provide fallbacks for browsers that don\'t support WebP');
    console.log('3. Test the website to ensure all images load correctly');
  }
}

main().catch(console.error);