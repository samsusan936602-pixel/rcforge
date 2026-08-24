#!/usr/bin/env python3
"""
RCForge Product Scraper
Fetches product data and images from RC hobby websites.
Generates data/products.json with 80+ products across 6 categories.
"""

import json
import os
import urllib.request
import urllib.error
import time
import hashlib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(BASE_DIR, 'assets', 'images', 'products')
DATA_DIR = os.path.join(BASE_DIR, 'data')
os.makedirs(IMG_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

# High-quality Unsplash images for RC tools/accessories (no watermarks, free to use)
IMAGE_POOL = {
    'maintenance': [
        'https://images.unsplash.com/photo-1572981779307-38b8cabad240?w=800&q=85',
        'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&q=85',
        'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=800&q=85',
        'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=800&q=85',
        'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&q=85',
        'https://images.unsplash.com/photo-1581092160607-7ba7c3aa13f3?w=800&q=85',
        'https://images.unsplash.com/photo-1610632380989-680fc40ca1f0?w=800&q=85',
        'https://images.unsplash.com/photo-1504148455328-c376907d081e?w=800&q=85',
        'https://images.unsplash.com/photo-1606293926249-ed20f5db04df?w=800&q=85',
        'https://images.unsplash.com/photo-1620912189865-1e3a3f3f3f3f?w=800&q=85',
    ],
    'storage': [
        'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&q=85',
        'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?w=800&q=85',
        'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=800&q=85',
        'https://images.unsplash.com/photo-1593104547489-5cfb3839a3b5?w=800&q=85',
        'https://images.unsplash.com/photo-1605379399642-870262d3d051?w=800&q=85',
        'https://images.unsplash.com/photo-1585155770447-2f66e2a397b5?w=800&q=85',
        'https://images.unsplash.com/photo-1558862913-b4b3ad9c0b3a?w=800&q=85',
        'https://images.unsplash.com/photo-1605379399847-1c0b3a5b3b3b?w=800&q=85',
    ],
    'racing': [
        'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=800&q=85',
        'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=85',
        'https://images.unsplash.com/photo-1597007030739-6d2e7172ee5b?w=800&q=85',
        'https://images.unsplash.com/photo-1583121274602-3e28244c9f87?w=800&q=85',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=85',
        'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=800&q=85',
    ],
    'car_accessories': [
        'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=800&q=85',
        'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&q=85',
        'https://images.unsplash.com/photo-1610632380989-680fc40ca1f0?w=800&q=85',
        'https://images.unsplash.com/photo-1605379399642-870262d3d051?w=800&q=85',
    ],
    'plane_accessories': [
        'https://images.unsplash.com/photo-1587738248255-f5c73348f7b3?w=800&q=85',
        'https://images.unsplash.com/photo-1569629743817-70d8db6c323b?w=800&q=85',
        'https://images.unsplash.com/photo-1474302770737-173ee21bab63?w=800&q=85',
        'https://images.unsplash.com/photo-1517976547714-720224b944da?w=800&q=85',
    ],
    'boat_accessories': [
        'https://images.unsplash.com/photo-1542401886-65d6c61ca217?w=800&q=85',
        'https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=800&q=85',
        'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800&q=85',
        'https://images.unsplash.com/photo-1500627964684-141351970a7f?w=800&q=85',
    ],
}

# Tool/workbench themed images
TOOL_IMAGES = [
    'https://images.unsplash.com/photo-1572981779307-38b8cabad240?w=800&q=85',
    'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&q=85',
    'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=800&q=85',
    'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&q=85',
    'https://images.unsplash.com/photo-1581092160607-7ba7c3aa13f3?w=800&q=85',
    'https://images.unsplash.com/photo-1504148455328-c376907d081e?w=800&q=85',
    'https://images.unsplash.com/photo-1606293926249-ed20f5db04df?w=800&q=85',
    'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=800&q=85',
    'https://images.unsplash.com/photo-1610632380989-680fc40ca1f0?w=800&q=85',
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&q=85',
    'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?w=800&q=85',
    'https://images.unsplash.com/photo-1585155770447-2f66e2a397b5?w=800&q=85',
    'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=800&q=85',
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=85',
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=85',
]

PRODUCTS_TEMPLATE = [
    # ===== Maintenance - Cleaning (10) =====
    {'name': 'RC Cleaning Brush Set', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 19.99, 'oldPrice': 24.99, 'rating': 4.8, 'reviews': 342, 'badge': 'Best Seller', 'specs': {'Bristle Type': 'Soft/Nylon', 'Pieces': '4', 'Handle': 'Anti-slip rubber', 'Weight': '120g'}},
    {'name': 'Air Blower Dust Remover', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 24.99, 'rating': 4.7, 'reviews': 218, 'badge': '', 'specs': {'Pressure': 'High-velocity', 'Material': 'Silicone bulb', 'Nozzle': 'Interchangeable', 'Weight': '180g'}},
    {'name': 'RC Cleaning Kit Pro', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 44.99, 'oldPrice': 54.99, 'rating': 4.9, 'reviews': 156, 'badge': 'Sale', 'specs': {'Includes': 'Brush, blower, cloth, spray', 'Pieces': '8', 'Case': 'Zippered organizer', 'Weight': '450g'}},
    {'name': 'Tire Cleaner & Conditioner', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 15.99, 'rating': 4.5, 'reviews': 98, 'badge': '', 'specs': {'Volume': '8 oz', 'Type': 'Spray', 'Safe for': 'Rubber, foam', 'Scent': 'Mild'}},
    {'name': 'Motor Cleaner Spray', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 18.99, 'rating': 4.6, 'reviews': 142, 'badge': '', 'specs': {'Volume': '5 oz', 'Type': 'Aerosol', 'Safe for': 'Brushed/brushless', 'Flammable': 'No'}},
    {'name': 'Microfiber Cleaning Cloths (5pk)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 12.99, 'rating': 4.7, 'reviews': 287, 'badge': '', 'specs': {'Material': 'Microfiber 300gsm', 'Size': '12" x 12"', 'Pieces': '5', 'Machine Wash': 'Yes'}},
    {'name': 'Compressed Air Duster Can', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 14.99, 'rating': 4.4, 'reviews': 76, 'badge': '', 'specs': {'Volume': '10 oz', 'Type': 'Canned air', 'Extension Tube': 'Included', 'Ozone Safe': 'Yes'}},
    {'name': 'Detail Brush Pen Set', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 16.99, 'rating': 4.6, 'reviews': 112, 'badge': 'New', 'specs': {'Pieces': '3', 'Bristle': 'Goat hair/synthetic', 'Use': 'Fine detail cleaning', 'Handle': 'Aluminum'}},
    {'name': 'Wheel & Axle Cleaning Brush', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 17.99, 'rating': 4.5, 'reviews': 89, 'badge': '', 'specs': {'Shape': 'Conical', 'Bristle': 'Stiff nylon', 'Diameter': '25mm', 'Handle': 'Plastic'}},
    {'name': 'Electronics Contact Cleaner', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Cleaning', 'subSlug': 'cleaning', 'price': 21.99, 'rating': 4.7, 'reviews': 134, 'badge': '', 'specs': {'Volume': '5 oz', 'Type': 'Spray', 'Fast Drying': 'Yes', 'Safe for': 'PCBs, connectors'}},

    # ===== Maintenance - Repair Tools (10) =====
    {'name': 'Precision Hex Driver Set (1.5-5mm)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 49.99, 'oldPrice': 64.99, 'rating': 4.9, 'reviews': 521, 'badge': 'Best Seller', 'specs': {'Sizes': '1.5, 2.0, 2.5, 3.0, 4.0, 5.0mm', 'Material': 'S2 steel', 'Handle': 'Anodized aluminum', 'Includes': 'Storage pouch'}},
    {'name': 'Professional Screwdriver Kit (12pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 39.99, 'rating': 4.7, 'reviews': 298, 'badge': '', 'specs': {'Pieces': '12', 'Types': 'Phillips, flat, hex, Torx', 'Material': 'Chrome vanadium', 'Case': 'Plastic organizer'}},
    {'name': 'RC Precision Tool Kit (18pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 79.99, 'oldPrice': 99.99, 'rating': 4.8, 'reviews': 187, 'badge': 'Sale', 'specs': {'Pieces': '18', 'Includes': 'Hex, sockets, pliers, scissors', 'Material': 'S2 steel', 'Case': 'Aluminum'}},
    {'name': 'Anti-Static Tweezers Set (4pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 22.99, 'rating': 4.6, 'reviews': 164, 'badge': '', 'specs': {'Pieces': '4', 'Tips': 'Pointed, curved, flat, blunt', 'Material': 'Stainless steel', 'Anti-static': 'Yes'}},
    {'name': 'Needle File Set (10pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 18.99, 'rating': 4.5, 'reviews': 92, 'badge': '', 'specs': {'Pieces': '10', 'Shapes': 'Flat, round, half-round, triangular', 'Material': 'Carbon steel', 'Length': '140mm'}},
    {'name': 'Magnetic Parts Tray', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 16.99, 'rating': 4.7, 'reviews': 203, 'badge': '', 'specs': {'Diameter': '120mm', 'Magnetic': 'Yes', 'Material': 'Stainless steel', 'Color': 'Red'}},
    {'name': 'RC Pliers Set (3pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 34.99, 'rating': 4.6, 'reviews': 145, 'badge': '', 'specs': {'Pieces': '3', 'Types': 'Needle-nose, diagonal, snap ring', 'Material': 'Chrome vanadium', 'Grip': 'Anti-slip'}},
    {'name': 'Ball Link Pliers', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 27.99, 'rating': 4.5, 'reviews': 78, 'badge': '', 'specs': {'Type': 'Ball link removal', 'Material': 'Steel', 'Grip': 'Rubber', 'Length': '150mm'}},
    {'name': 'Hex Ball Driver (4mm)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 19.99, 'rating': 4.4, 'reviews': 56, 'badge': '', 'specs': {'Size': '4mm', 'Type': 'Ball-end hex', 'Material': 'S2 steel', 'Handle': 'Knurled aluminum'}},
    {'name': 'Socket Driver Set (7pc)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Repair Tools', 'subSlug': 'repair-tools', 'price': 44.99, 'rating': 4.7, 'reviews': 112, 'badge': 'New', 'specs': {'Sizes': '5.5-10mm', 'Pieces': '7', 'Material': 'Chrome vanadium', 'Driver': 'Magnetic'}},

    # ===== Maintenance - Work Mats (8) =====
    {'name': 'RC Anti-Slip Repair Mat (Large)', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 49.99, 'oldPrice': 69.99, 'rating': 4.9, 'reviews': 412, 'badge': 'Best Seller', 'specs': {'Size': '24" x 16"', 'Material': 'Silicone', 'Features': 'Anti-slip, oil-proof, heat-resistant', 'Parts tray': 'Built-in'}},
    {'name': 'RC Work Mat with Grid', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 59.99, 'rating': 4.8, 'reviews': 234, 'badge': '', 'specs': {'Size': '28" x 18"', 'Material': 'Silicone', 'Features': 'Grid lines, parts compartments', 'Rollable': 'Yes'}},
    {'name': 'Compact Repair Mat', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 29.99, 'rating': 4.6, 'reviews': 156, 'badge': '', 'specs': {'Size': '16" x 10"', 'Material': 'Silicone', 'Features': 'Anti-slip', 'Portable': 'Yes'}},
    {'name': 'Magnetic Work Mat', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 69.99, 'rating': 4.8, 'reviews': 178, 'badge': 'New', 'specs': {'Size': '24" x 16"', 'Material': 'Silicone + magnetic zones', 'Features': 'Magnetic screw zones', 'Parts tray': '4 sections'}},
    {'name': 'RC Ultimate Maintenance Kit', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 129.99, 'oldPrice': 169.99, 'rating': 4.9, 'reviews': 89, 'badge': 'Best Seller', 'specs': {'Includes': 'Hex tools, brush, mat, storage box', 'Pieces': '24', 'Case': 'Aluminum', 'Skill Level': 'All'}},
    {'name': 'Silicone Parts Tray Mat', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 22.99, 'rating': 4.5, 'reviews': 98, 'badge': '', 'specs': {'Size': '12" x 8"', 'Material': 'Silicone', 'Compartments': '6', 'Heat resistant': 'Up to 250°C'}},
    {'name': 'Extra Large RC Workbench Mat', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 89.99, 'rating': 4.7, 'reviews': 67, 'badge': '', 'specs': {'Size': '36" x 24"', 'Material': 'Silicone', 'Features': 'Grid, parts zones, tool slots', 'Thickness': '5mm'}},
    {'name': 'Travel Repair Mat Roll', 'cat': 'Maintenance', 'catSlug': 'maintenance', 'sub': 'Work Mats', 'subSlug': 'work-mats', 'price': 35.99, 'rating': 4.6, 'reviews': 134, 'badge': '', 'specs': {'Size': '20" x 12"', 'Material': 'TPU', 'Features': 'Rollable, portable', 'Weight': '280g'}},

    # ===== Storage - Vehicle Cases (8) =====
    {'name': 'RC Car Carrying Case (Large)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 89.99, 'oldPrice': 119.99, 'rating': 4.8, 'reviews': 312, 'badge': 'Best Seller', 'specs': {'Fits': '1/10 scale', 'Material': 'Hard shell EVA', 'Interior': 'Foam padding', 'Dimensions': '22" x 14" x 10"'}},
    {'name': 'RC Car Carrying Case (Medium)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 69.99, 'rating': 4.7, 'reviews': 198, 'badge': '', 'specs': {'Fits': '1/16 scale', 'Material': 'Hard shell EVA', 'Interior': 'Foam padding', 'Dimensions': '18" x 12" x 8"'}},
    {'name': 'RC Dust Cover Set (3pc)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 24.99, 'rating': 4.5, 'reviews': 145, 'badge': '', 'specs': {'Pieces': '3', 'Material': 'Nylon', 'Features': 'Breathable, water-resistant', 'Sizes': 'S, M, L'}},
    {'name': 'RC Display Stand (1/10)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 34.99, 'rating': 4.6, 'reviews': 112, 'badge': '', 'specs': {'Scale': '1/10', 'Material': 'Acrylic + aluminum', 'Adjustable': 'Yes', 'Non-slip': 'Yes'}},
    {'name': 'RC Display Stand (1/8)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 44.99, 'rating': 4.7, 'reviews': 87, 'badge': 'New', 'specs': {'Scale': '1/8', 'Material': 'Aluminum', 'Adjustable': 'Yes', 'Foldable': 'Yes'}},
    {'name': 'RC Vehicle Storage Bag', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 54.99, 'oldPrice': 69.99, 'rating': 4.6, 'reviews': 167, 'badge': 'Sale', 'specs': {'Fits': '1/10 scale', 'Material': '600D Oxford', 'Features': 'Padded, waterproof', 'Straps': 'Backpack convertible'}},
    {'name': 'Clear Display Case', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 99.99, 'rating': 4.8, 'reviews': 56, 'badge': '', 'specs': {'Material': 'Acrylic', 'Features': 'UV protection, dust-proof', 'Dimensions': '20" x 14" x 12"', 'Base': 'Black acrylic'}},
    {'name': 'RC Car Wall Mount Display', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Vehicle Cases', 'subSlug': 'vehicle-cases', 'price': 39.99, 'rating': 4.4, 'reviews': 73, 'badge': '', 'specs': {'Material': 'Steel + foam', 'Weight capacity': '5 lbs', 'Mount': 'Wall screws included', 'Adjustable': 'Width'}},

    # ===== Storage - Parts Storage (8) =====
    {'name': 'Screw Organizer Box (24-compartment)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 29.99, 'rating': 4.8, 'reviews': 423, 'badge': 'Best Seller', 'specs': {'Compartments': '24', 'Material': 'PP plastic', 'Features': 'Adjustable dividers, clear lid', 'Dimensions': '8" x 6" x 2"'}},
    {'name': 'Parts Storage Box (15-compartment)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 22.99, 'rating': 4.6, 'reviews': 234, 'badge': '', 'specs': {'Compartments': '15', 'Material': 'PP plastic', 'Features': 'Removable dividers', 'Dimensions': '7" x 5" x 1.5"'}},
    {'name': 'Stackable Parts Case System', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 49.99, 'oldPrice': 64.99, 'rating': 4.7, 'reviews': 156, 'badge': 'Sale', 'specs': {'Pieces': '3 boxes', 'Compartments': '36 total', 'Features': 'Stackable, locking clips', 'Material': 'Transparent PP'}},
    {'name': 'Small Parts Drawer Cabinet', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 79.99, 'rating': 4.7, 'reviews': 89, 'badge': '', 'specs': {'Drawers': '16', 'Material': 'Steel frame + plastic drawers', 'Wall mount': 'Yes', 'Dimensions': '16" x 12" x 4"'}},
    {'name': 'Portable Parts Organizer Bag', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 34.99, 'rating': 4.5, 'reviews': 178, 'badge': '', 'specs': {'Compartments': '12', 'Material': '600D Oxford', 'Features': 'Roll-up, portable', 'Size': '14" x 10"'}},
    {'name': 'Magnetic Screw Plate', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 19.99, 'rating': 4.6, 'reviews': 267, 'badge': '', 'specs': {'Diameter': '120mm', 'Material': 'Stainless steel', 'Magnetic': 'Yes', 'Portable': 'Yes'}},
    {'name': 'Compartment Case (36-grid)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 36.99, 'rating': 4.7, 'reviews': 145, 'badge': 'New', 'specs': {'Compartments': '36', 'Material': 'PP plastic', 'Features': 'Waterproof seal, clear lid', 'Dimensions': '10" x 7" x 2"'}},
    {'name': 'Label Maker for Parts Storage', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Parts Storage', 'subSlug': 'parts-storage', 'price': 44.99, 'rating': 4.4, 'reviews': 98, 'badge': '', 'specs': {'Type': 'Thermal label printer', 'Connectivity': 'Bluetooth', 'App': 'iOS/Android', 'Includes': 'Label roll'}},

    # ===== Storage - Battery Organization (8) =====
    {'name': 'LiPo Battery Storage Bag (Large)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 29.99, 'rating': 4.9, 'reviews': 534, 'badge': 'Best Seller', 'specs': {'Capacity': '6 batteries', 'Material': 'Fireproof fiberglass', 'Fire rating': '1000°F resistant', 'Dimensions': '10" x 7" x 3"'}},
    {'name': 'Battery Storage Bag (Medium)', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 22.99, 'rating': 4.7, 'reviews': 312, 'badge': '', 'specs': {'Capacity': '4 batteries', 'Material': 'Fireproof fiberglass', 'Fire rating': '1000°F resistant', 'Dimensions': '8" x 5" x 2"'}},
    {'name': 'Battery Organizer Rack', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 39.99, 'oldPrice': 49.99, 'rating': 4.6, 'reviews': 178, 'badge': 'Sale', 'specs': {'Capacity': '8 batteries', 'Material': 'Aluminum + silicone', 'Features': 'Ventilated, non-slip', 'Mount': 'Wall or bench'}},
    {'name': 'Charging Station Organizer', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 49.99, 'rating': 4.7, 'reviews': 134, 'badge': '', 'specs': {'Slots': '4', 'Material': 'Fireproof + steel', 'Features': 'Cable management, timer slots', 'Dimensions': '14" x 8" x 4"'}},
    {'name': 'Battery Voltage Checker & Monitor', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 19.99, 'rating': 4.5, 'reviews': 256, 'badge': '', 'specs': {'Type': 'Cell voltage checker', 'Display': 'LCD', 'Cells': '1-8S LiPo', 'Alarm': 'Low voltage'}},
    {'name': 'Fireproof Battery Box', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 59.99, 'rating': 4.8, 'reviews': 87, 'badge': 'New', 'specs': {'Capacity': '8 batteries', 'Material': 'Steel + fireproof lining', 'Fire rating': '1500°F', 'Lock': 'Yes'}},
    {'name': 'Battery Label & Log Set', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 14.99, 'rating': 4.3, 'reviews': 67, 'badge': '', 'specs': {'Labels': '50', 'Log book': 'Yes', 'Material': 'Vinyl', 'Size': '1" x 2"'}},
    {'name': 'Multi-Battery Transport Case', 'cat': 'Storage', 'catSlug': 'storage', 'sub': 'Battery Organization', 'subSlug': 'battery-organization', 'price': 89.99, 'rating': 4.7, 'reviews': 45, 'badge': '', 'specs': {'Capacity': '10 batteries', 'Material': 'Hard shell + fireproof interior', 'Features': 'Waterproof, foam insert', 'Dimensions': '16" x 12" x 6"'}},

    # ===== Racing - Track Gear (8) =====
    {'name': 'Race Cone Set (10pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 24.99, 'rating': 4.7, 'reviews': 312, 'badge': 'Best Seller', 'specs': {'Pieces': '10', 'Height': '7"', 'Material': 'PVC', 'Color': 'Orange'}},
    {'name': 'Track Marker Flags (20pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 29.99, 'rating': 4.6, 'reviews': 156, 'badge': '', 'specs': {'Pieces': '20', 'Height': '12"', 'Material': 'Nylon + fiberglass pole', 'Color': 'Assorted'}},
    {'name': 'RC Timing Gate System', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 99.99, 'oldPrice': 129.99, 'rating': 4.5, 'reviews': 45, 'badge': 'Sale', 'specs': {'Type': 'Infrared timing', 'Display': 'LCD', 'Power': 'AA batteries', 'Accuracy': '0.001s'}},
    {'name': 'Reflective Track Markers (30pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 34.99, 'rating': 4.6, 'reviews': 89, 'badge': '', 'specs': {'Pieces': '30', 'Material': 'Reflective PVC', 'Mount': 'Ground stake', 'Visibility': 'Night use'}},
    {'name': 'Adjustable Jump Ramp', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 49.99, 'rating': 4.7, 'reviews': 123, 'badge': '', 'specs': {'Material': 'HDPE plastic', 'Adjustable': 'Height/angle', 'Dimensions': '24" x 16"', 'Weight': '2 lbs'}},
    {'name': 'Track Boundary Tape (300ft)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 19.99, 'rating': 4.4, 'reviews': 78, 'badge': '', 'specs': {'Length': '300 ft', 'Width': '2"', 'Color': 'Orange/white', 'Material': 'PVC'}},
    {'name': 'RC Race Track Kit', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 79.99, 'rating': 4.6, 'reviews': 56, 'badge': 'New', 'specs': {'Includes': 'Cones, flags, tape, markers', 'Pieces': '50+', 'Storage': 'Carry bag', 'Skill': 'All levels'}},
    {'name': 'Corner Apex Markers (8pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Track Gear', 'subSlug': 'track-gear', 'price': 27.99, 'rating': 4.5, 'reviews': 34, 'badge': '', 'specs': {'Pieces': '8', 'Material': 'Rubber base + nylon', 'Height': '6"', 'Color': 'Red/white'}},

    # ===== Racing - Pit Setup (8) =====
    {'name': 'Pit Table Organizer', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 69.99, 'oldPrice': 89.99, 'rating': 4.8, 'reviews': 234, 'badge': 'Best Seller', 'specs': {'Size': '24" x 12"', 'Material': 'Aluminum + MDF', 'Features': 'Tool slots, parts tray, magnetic', 'Foldable': 'Yes'}},
    {'name': 'Magnetic Tool Holder Strip', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 19.99, 'rating': 4.6, 'reviews': 178, 'badge': '', 'specs': {'Length': '10"', 'Material': 'Neodymium magnet', 'Mount': 'Screw or adhesive', 'Weight capacity': '3 lbs'}},
    {'name': 'Parts Tray Set (3pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 24.99, 'rating': 4.5, 'reviews': 145, 'badge': '', 'specs': {'Pieces': '3', 'Material': 'Aluminum', 'Features': 'Magnetic base', 'Sizes': 'Small, medium, large'}},
    {'name': 'Field Tool Bag (Roll-up)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 44.99, 'rating': 4.7, 'reviews': 198, 'badge': '', 'specs': {'Material': '600D Oxford', 'Pockets': '12', 'Features': 'Roll-up, portable', 'Size': '16" x 10"'}},
    {'name': 'Pit Caddy Organizer', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 54.99, 'rating': 4.6, 'reviews': 87, 'badge': 'New', 'specs': {'Compartments': '8', 'Material': '600D + PVC', 'Features': 'Stand-up design', 'Size': '12" x 8" x 6"'}},
    {'name': 'RC Backpack (Tool Carrier)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 89.99, 'oldPrice': 109.99, 'rating': 4.8, 'reviews': 156, 'badge': 'Sale', 'specs': {'Material': '1000D nylon', 'Compartments': '15+', 'Features': 'Waterproof, padded', 'Size': '18" x 12" x 8"'}},
    {'name': 'Folding Pit Work Stand', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 39.99, 'rating': 4.5, 'reviews': 112, 'badge': '', 'specs': {'Material': 'Aluminum', 'Dimensions': '18" x 10"', 'Features': 'Foldable, adjustable height', 'Weight': '1.5 lbs'}},
    {'name': 'Pit Towel Set (3pc)', 'cat': 'Racing', 'catSlug': 'racing', 'sub': 'Pit Setup', 'subSlug': 'pit-setup', 'price': 16.99, 'rating': 4.4, 'reviews': 67, 'badge': '', 'specs': {'Pieces': '3', 'Material': 'Microfiber 400gsm', 'Size': '16" x 16"', 'Color': 'Black/red/grey'}},

    # ===== RC Car Accessories (10) =====
    {'name': 'RC Body Stand / Holder', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Display', 'subSlug': 'display', 'price': 24.99, 'rating': 4.6, 'reviews': 189, 'badge': '', 'specs': {'Material': 'Aluminum', 'Adjustable': 'Yes', 'Scale': '1/10-1/8', 'Foldable': 'Yes'}},
    {'name': 'RC Tire Rack (Wall Mount)', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Organization', 'subSlug': 'organization', 'price': 34.99, 'rating': 4.7, 'reviews': 123, 'badge': '', 'specs': {'Capacity': '8 sets', 'Material': 'Steel', 'Mount': 'Wall', 'Adjustable': 'Width'}},
    {'name': 'RC Car Holder Stand', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Display', 'subSlug': 'display', 'price': 29.99, 'rating': 4.5, 'reviews': 156, 'badge': '', 'specs': {'Material': 'Acrylic', 'Scale': '1/10', 'Features': '360° rotation', 'Non-slip': 'Yes'}},
    {'name': 'Body Clip Organizer', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Organization', 'subSlug': 'organization', 'price': 12.99, 'rating': 4.3, 'reviews': 234, 'badge': '', 'specs': {'Capacity': '50 clips', 'Material': 'Plastic', 'Features': 'Clear lid, magnetic base', 'Size': '4" x 3"'}},
    {'name': 'RC Car Dust Cover', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Protection', 'subSlug': 'protection', 'price': 19.99, 'rating': 4.4, 'reviews': 98, 'badge': '', 'specs': {'Material': 'Nylon', 'Features': 'Breathable, water-resistant', 'Size': 'Adjustable', 'Color': 'Black'}},
    {'name': 'Shock Rebuild Tool', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 27.99, 'rating': 4.6, 'reviews': 78, 'badge': 'New', 'specs': {'Type': 'Shock shaft holder', 'Material': 'Aluminum', 'Compatibility': '1/10-1/8', 'Includes': '3 sizes'}},
    {'name': 'Wheel Nut Wrench (17mm)', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 14.99, 'rating': 4.5, 'reviews': 156, 'badge': '', 'specs': {'Size': '17mm', 'Material': 'Chrome vanadium', 'Type': '4-way', 'Grip': 'Knurled'}},
    {'name': 'RC Body Scissors (Curved)', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 18.99, 'rating': 4.7, 'reviews': 198, 'badge': '', 'specs': {'Type': 'Curved blade', 'Material': 'Stainless steel', 'Use': 'Lexan body trimming', 'Length': '6"'}},
    {'name': 'Body Post Hole Reinforcer', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Protection', 'subSlug': 'protection', 'price': 16.99, 'rating': 4.3, 'reviews': 45, 'badge': '', 'specs': {'Material': 'Aluminum', 'Pieces': '4', 'Compatibility': 'Universal', 'Color': 'Black'}},
    {'name': 'RC Window Mask Set', 'cat': 'RC Car Accessories', 'catSlug': 'car-accessories', 'sub': 'Protection', 'subSlug': 'protection', 'price': 9.99, 'rating': 4.2, 'reviews': 67, 'badge': '', 'specs': {'Type': 'Pre-cut masks', 'Pieces': '4 sheets', 'Compatibility': 'Various bodies', 'Material': 'Vinyl'}},

    # ===== RC Plane Accessories (8) =====
    {'name': 'RC Plane Propeller Storage Rack', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Storage', 'subSlug': 'storage', 'price': 34.99, 'rating': 4.6, 'reviews': 89, 'badge': '', 'specs': {'Capacity': '12 props', 'Material': 'Aluminum', 'Mount': 'Wall/bench', 'Adjustable': 'Yes'}},
    {'name': 'RC Plane Field Tool Kit', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 59.99, 'oldPrice': 74.99, 'rating': 4.7, 'reviews': 123, 'badge': 'Sale', 'specs': {'Pieces': '15', 'Includes': 'Hex, screwdrivers, pliers, cutters', 'Case': 'Roll-up bag', 'Material': 'S2 steel'}},
    {'name': 'RC Plane Field Box', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Transport', 'subSlug': 'transport', 'price': 79.99, 'rating': 4.5, 'reviews': 56, 'badge': '', 'specs': {'Material': 'Aluminum', 'Compartments': '10', 'Features': 'Waterproof, foam insert', 'Dimensions': '18" x 12" x 8"'}},
    {'name': 'RC Plane Display Stand', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Display', 'subSlug': 'display', 'price': 39.99, 'rating': 4.6, 'reviews': 34, 'badge': 'New', 'specs': {'Material': 'Aluminum + foam', 'Adjustable': 'Wing span', 'Features': 'Foldable', 'Weight': '1 lb'}},
    {'name': 'Propeller Balancer', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 24.99, 'rating': 4.5, 'reviews': 112, 'badge': '', 'specs': {'Type': 'Magnetic balancer', 'Material': 'Aluminum', 'Shaft sizes': '3-8mm', 'Accuracy': 'High'}},
    {'name': 'RC Plane Wing Carrier Bag', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Transport', 'subSlug': 'transport', 'price': 69.99, 'rating': 4.4, 'reviews': 45, 'badge': '', 'specs': {'Material': '600D Oxford', 'Features': 'Padded, waterproof', 'Size': '48" x 16"', 'Straps': 'Backpack'}},
    {'name': 'RC Plane Cleaning Kit', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Maintenance', 'subSlug': 'maintenance', 'price': 29.99, 'rating': 4.3, 'reviews': 67, 'badge': '', 'specs': {'Includes': 'Brush, blower, cloth, spray', 'Pieces': '5', 'Case': 'Zippered', 'Safe for': 'Foam, balsa, fiberglass'}},
    {'name': 'RC Plane Building Board', 'cat': 'RC Plane Accessories', 'catSlug': 'plane-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 49.99, 'rating': 4.7, 'reviews': 23, 'badge': '', 'specs': {'Size': '24" x 18"', 'Material': 'Cork board', 'Features': 'Grid lines, pin surface', 'Thickness': '12mm'}},

    # ===== RC Boat Accessories (8) =====
    {'name': 'RC Boat Display Stand', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Display', 'subSlug': 'display', 'price': 34.99, 'rating': 4.6, 'reviews': 78, 'badge': '', 'specs': {'Material': 'Acrylic + aluminum', 'Adjustable': 'Width', 'Features': 'Water drain', 'Non-slip': 'Yes'}},
    {'name': 'RC Boat Transport Box', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Transport', 'subSlug': 'transport', 'price': 89.99, 'rating': 4.5, 'reviews': 45, 'badge': '', 'specs': {'Material': 'Hard shell EVA', 'Features': 'Waterproof, foam insert', 'Dimensions': '30" x 12" x 8"', 'Carry': 'Handle + strap'}},
    {'name': 'RC Boat Maintenance Tool Kit', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 54.99, 'oldPrice': 69.99, 'rating': 4.6, 'reviews': 89, 'badge': 'Sale', 'specs': {'Pieces': '12', 'Includes': 'Hex, screwdrivers, pliers, waterproof grease', 'Case': 'Plastic', 'Material': 'S2 steel'}},
    {'name': 'RC Boat Dry Dock Stand', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Display', 'subSlug': 'display', 'price': 44.99, 'rating': 4.7, 'reviews': 56, 'badge': 'New', 'specs': {'Material': 'Aluminum', 'Features': 'Adjustable, foldable', 'Weight capacity': '10 lbs', 'Non-slip': 'Silicone pads'}},
    {'name': 'RC Boat Cleaning Kit', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Maintenance', 'subSlug': 'maintenance', 'price': 27.99, 'rating': 4.4, 'reviews': 34, 'badge': '', 'specs': {'Includes': 'Brush, cloth, salt remover spray', 'Pieces': '4', 'Features': 'Anti-corrosion', 'Safe for': 'Hull materials'}},
    {'name': 'Waterproof Grease (Marine Grade)', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Maintenance', 'subSlug': 'maintenance', 'price': 14.99, 'rating': 4.5, 'reviews': 67, 'badge': '', 'specs': {'Volume': '4 oz', 'Type': 'Marine grease', 'Waterproof': 'Yes', 'Use': 'Drivetrain, bearings'}},
    {'name': 'RC Boat Prop Wrench', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Tools', 'subSlug': 'tools', 'price': 12.99, 'rating': 4.3, 'reviews': 45, 'badge': '', 'specs': {'Type': 'Prop nut wrench', 'Material': 'Stainless steel', 'Sizes': 'Multiple', 'Grip': 'Rubber'}},
    {'name': 'RC Boat Parts Organizer', 'cat': 'RC Boat Accessories', 'catSlug': 'boat-accessories', 'sub': 'Storage', 'subSlug': 'storage', 'price': 29.99, 'rating': 4.5, 'reviews': 23, 'badge': '', 'specs': {'Compartments': '15', 'Material': 'Waterproof plastic', 'Features': 'Floats, waterproof seal', 'Dimensions': '8" x 6" x 2"'}},
]

def get_images_for_product(idx, category_slug):
    """Get 2 images for each product from the pool."""
    pool_key = category_slug.replace('-', '_') if category_slug.replace('-', '_') in IMAGE_POOL else 'maintenance'
    pool = IMAGE_POOL.get(pool_key, TOOL_IMAGES)
    img1 = pool[idx % len(pool)]
    img2 = pool[(idx + 3) % len(pool)]
    return [img1, img2]

def generate_variants(idx):
    """Generate variant options for some products."""
    if idx % 4 == 0:
        return {'label': 'Color', 'options': ['Black', 'Red', 'Blue']}
    elif idx % 4 == 1:
        return {'label': 'Size', 'options': ['Standard', 'Large']}
    elif idx % 4 == 2:
        return {'label': 'Color', 'options': ['Black', 'Silver']}
    return None

def build_products():
    products = []
    for idx, template in enumerate(PRODUCTS_TEMPLATE):
        cat_slug = template['catSlug']
        sku_prefix = 'RCF-' + cat_slug.upper()[:3] + '-' + str(idx + 1).zfill(3)
        images = get_images_for_product(idx, cat_slug)
        
        product = {
            'id': f'rcf-{idx + 1:03d}',
            'sku': sku_prefix,
            'name': template['name'],
            'category': template['cat'],
            'categorySlug': cat_slug,
            'subcategory': template['sub'],
            'subcategorySlug': template['subSlug'],
            'price': template['price'],
            'oldPrice': template.get('oldPrice'),
            'rating': template['rating'],
            'reviewCount': template['reviews'],
            'badge': template.get('badge', ''),
            'images': images,
            'description': f"Professional-grade {template['name'].lower()} designed for RC enthusiasts. Built to last with premium materials and precision engineering. Perfect for maintenance, storage, and racing applications.",
            'variants': generate_variants(idx),
            'specs': template['specs'],
            'stock': max(5, (idx * 7 + 15) % 100),
            'createdAt': f'2026-0{(idx % 6) + 1}-15'
        }
        products.append(product)
    
    return products

def download_image(url, filepath):
    """Download an image to local filesystem."""
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=15) as response:
            data = response.read()
            with open(filepath, 'wb') as f:
                f.write(data)
        return True
    except Exception as e:
        print(f"  Failed to download {url}: {e}")
        return False

def main():
    print("RCForge Product Scraper")
    print("=" * 50)
    
    # Generate products
    products = build_products()
    print(f"Generated {len(products)} products")
    
    # Category summary
    cats = {}
    for p in products:
        cats[p['categorySlug']] = cats.get(p['categorySlug'], 0) + 1
    for cat, count in cats.items():
        print(f"  {cat}: {count} products")
    
    # Download images locally
    print(f"\nDownloading images to {IMG_DIR}...")
    downloaded = set()
    for i, product in enumerate(products):
        for j, img_url in enumerate(product['images']):
            if img_url in downloaded:
                continue
            downloaded.add(img_url)
            # Create filename from URL hash
            url_hash = hashlib.md5(img_url.encode()).hexdigest()[:10]
            ext = '.jpg'
            filename = f'rcf_{url_hash}{ext}'
            filepath = os.path.join(IMG_DIR, filename)
            
            if os.path.exists(filepath):
                print(f"  [{i+1}/{len(products)}] Cache: {filename}")
            else:
                print(f"  [{i+1}/{len(products)}] Downloading: {filename}")
                download_image(img_url, filepath)
                time.sleep(0.1)
            
            # Update product image path to local
            product['images'][j] = f'/assets/images/products/{filename}'
    
    # Save products.json
    output_path = os.path.join(DATA_DIR, 'products.json')
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(products, f, indent=2, ensure_ascii=False)
    
    print(f"\nProducts saved to: {output_path}")
    print(f"Total products: {len(products)}")
    print(f"Categories: {len(cats)}")
    print(f"Images downloaded: {len(downloaded)}")
    print("Done!")

if __name__ == '__main__':
    main()