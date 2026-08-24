#!/usr/bin/env python3
"""
Fetch unique real product images for each RCForge product.
Uses Bing Image Search to find real RC tool/product photos.
Deletes products that cannot get a unique image.
"""

import json
import os
import re
import time
import urllib.request
import urllib.parse
import hashlib
import ssl

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(BASE_DIR, 'assets', 'images', 'products')
DATA_PATH = os.path.join(BASE_DIR, 'data', 'products.json')

# SSL context that doesn't verify (for scraping)
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Referer': 'https://www.bing.com/',
}

def download_image(url, filepath, timeout=15):
    """Download an image from URL to local file."""
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': HEADERS['User-Agent'],
            'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        })
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as response:
            data = response.read()
            if len(data) < 2000:  # Too small, probably error page
                return False
            # Check if it's actually an image
            if data[:4] == b'\xff\xd8\xff\xe0' or data[:4] == b'\xff\xd8\xff\xe1':  # JPEG
                ext = '.jpg'
            elif data[:8] == b'\x89PNG\r\n\x1a\n':  # PNG
                ext = '.png'
            elif data[:6] == b'GIF89a' or data[:6] == b'GIF87a':  # GIF
                ext = '.gif'
            elif data[:4] == b'RIFF' and data[8:12] == b'WEBP':  # WebP
                ext = '.webp'
            else:
                return False
            # Change extension if needed
            if not filepath.endswith(ext):
                filepath = os.path.splitext(filepath)[0] + ext
            with open(filepath, 'wb') as f:
                f.write(data)
            return filepath
    except Exception as e:
        return False

def bing_image_search(query, count=5):
    """Search Bing Images and return image URLs."""
    query_encoded = urllib.parse.quote(query)
    url = f'https://www.bing.com/images/search?q={query_encoded}&first=1&count={count}&form=HDRSC2'
    
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15, context=ctx) as response:
            html = response.read().decode('utf-8', errors='ignore')
        
        # Extract image URLs from murl pattern
        urls = re.findall(r'murl&quot;:&quot;(https?://[^&]+)&quot;', html)
        if not urls:
            urls = re.findall(r'"murl":"(https?://[^"]+)"', html)
        
        # Filter to keep only likely image URLs
        valid_urls = []
        for u in urls:
            u = u.replace('\\/', '/')
            lower = u.lower()
            if any(lower.endswith(ext) for ext in ['.jpg', '.jpeg', '.png', '.webp']):
                valid_urls.append(u)
            elif 'image' in lower or 'photo' in lower or 'img' in lower:
                valid_urls.append(u)
        
        return valid_urls[:count]
    except Exception as e:
        print(f'  Search error: {e}')
        return []

def google_image_search(query, count=5):
    """Search Google Images as fallback."""
    query_encoded = urllib.parse.quote(query)
    url = f'https://www.google.com/search?q={query_encoded}&tbm=isch&ijn=0'
    
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15, context=ctx) as response:
            html = response.read().decode('utf-8', errors='ignore')
        
        # Extract image URLs
        urls = re.findall(r'"ou":"(https?://[^"]+)"', html)
        if not urls:
            urls = re.findall(r'imgurl=(https?://[^&]+)', html)
        
        return urls[:count]
    except:
        return []

def get_unique_filename(product_id, existing_files):
    """Generate a unique filename for a product image."""
    base = f'rcf_{product_id.replace("-", "_")}'
    filename = f'{base}.jpg'
    counter = 1
    while filename in existing_files:
        filename = f'{base}_{counter}.jpg'
        counter += 1
    existing_files.add(filename)
    return filename

def main():
    # Load products
    with open(DATA_PATH, 'r', encoding='utf-8') as f:
        products = json.load(f)
    
    print(f'Total products: {len(products)}')
    
    # Get existing local images (old ones to be replaced)
    existing_files = set(os.listdir(IMG_DIR))
    downloaded_map = {}  # product_id -> local path
    failed_products = []
    
    for i, product in enumerate(products):
        pid = product['id']
        name = product['name']
        
        # Build search query from product name + category
        query = f'{name} RC'
        
        print(f'[{i+1}/{len(products)}] Searching: {query}')
        
        # Search Bing first, then Google
        image_urls = bing_image_search(query, count=8)
        if not image_urls:
            print(f'  Bing failed, trying Google...')
            image_urls = google_image_search(query, count=8)
        
        if not image_urls:
            print(f'  NO IMAGES FOUND - marking for deletion')
            failed_products.append(pid)
            continue
        
        # Try downloading images one by one
        filename = get_unique_filename(pid, existing_files)
        filepath = os.path.join(IMG_DIR, filename)
        success = False
        
        for img_url in image_urls:
            print(f'  Trying: {img_url[:80]}...')
            result = download_image(img_url, filepath)
            if result:
                downloaded_map[pid] = f'/assets/images/products/{os.path.basename(result)}'
                print(f'  OK: {downloaded_map[pid]}')
                success = True
                break
            time.sleep(0.2)
        
        if not success:
            print(f'  ALL DOWNLOADS FAILED - marking for deletion')
            failed_products.append(pid)
        
        time.sleep(0.5)  # Be polite
    
    # Remove failed products
    print(f'\n=== SUMMARY ===')
    print(f'Total products: {len(products)}')
    print(f'Successful downloads: {len(downloaded_map)}')
    print(f'Failed (to delete): {len(failed_products)}')
    
    if failed_products:
        print(f'\nDeleting products:')
        for pid in failed_products:
            name = next((p['name'] for p in products if p['id'] == pid), pid)
            print(f'  {pid}: {name}')
    
    # Update products: set unique image + remove failed
    updated_products = []
    for product in products:
        pid = product['id']
        if pid in failed_products:
            continue
        if pid in downloaded_map:
            product['images'] = [downloaded_map[pid]]
        updated_products.append(product)
    
    # Save updated products.json
    with open(DATA_PATH, 'w', encoding='utf-8') as f:
        json.dump(updated_products, f, indent=2, ensure_ascii=False)
    
    print(f'\nFinal product count: {len(updated_products)}')
    
    # Verify uniqueness
    all_imgs = [img for p in updated_products for img in p['images']]
    unique_imgs = set(all_imgs)
    print(f'Total images: {len(all_imgs)}')
    print(f'Unique images: {len(unique_imgs)}')
    print(f'All unique: {len(all_imgs) == len(unique_imgs)}')
    
    # Category summary
    cats = {}
    for p in updated_products:
        cats[p['categorySlug']] = cats.get(p['categorySlug'], 0) + 1
    print(f'\nCategory breakdown:')
    for c, n in sorted(cats.items()):
        print(f'  {c}: {n}')

if __name__ == '__main__':
    main()
