import type { TechObject } from './objects';

// Real objects, part B (C558): boxes are computed from the SVG coordinates of each drawn part.
export const PART_B: Record<string, TechObject> = {
  "microphone": {
    id: "microphone",
    name: { en: "Microphone", hi: "माइक्रोफ़ोन", hinglish: "Microphone" },
    viewBox: [500, 800],
    parts: [
      { id: "grille", label: { en: "Grille", hi: "जाली", hinglish: "Jaali (grille)" }, box: [32.4, 6.5, 35.2, 27.5] },
      { id: "capsule", label: { en: "Capsule (sound sensor)", hi: "कैप्सूल (आवाज़ पकड़ने वाला)", hinglish: "Capsule (awaaz pakadta hai)" }, box: [38.4, 12.9, 23.2, 15.7] },
      { id: "body", label: { en: "Body", hi: "बॉडी", hinglish: "Body" }, box: [34, 35, 32, 33] },
      { id: "stand", label: { en: "Stand", hi: "स्टैंड", hinglish: "Stand" }, box: [17.2, 71.9, 65.6, 23.7] },
      { id: "cable", label: { en: "Cable", hi: "तार", hinglish: "Cable (taar)" }, box: [77.6, 87.8, 22.4, 10] },
    ],
  },
  "webcam": {
    id: "webcam",
    name: { en: "Webcam", hi: "वेबकैम", hinglish: "Webcam" },
    viewBox: [700, 450],
    parts: [
      { id: "lens", label: { en: "Lens", hi: "लेंस", hinglish: "Lens" }, box: [39.4, 18, 21.2, 32.9] },
      { id: "light", label: { en: "Light (camera on)", hi: "लाइट (कैमरा चालू)", hinglish: "Light (camera on hai)" }, box: [62.7, 30.9, 4.6, 7.1] },
      { id: "microphone", label: { en: "Microphone", hi: "माइक्रोफ़ोन", hinglish: "Microphone" }, box: [26.6, 30.2, 5.4, 8.5] },
      { id: "clip", label: { en: "Clip", hi: "क्लिप", hinglish: "Clip" }, box: [29.4, 54.2, 41.2, 38.7] },
    ],
  },
  "router": {
    id: "router",
    name: { en: "Wi-Fi router", hi: "वाई-फ़ाई राउटर", hinglish: "Wi-Fi router" },
    viewBox: [1000, 650],
    parts: [
      { id: "antennas", label: { en: "Antennas", hi: "एंटीना", hinglish: "Antennas" }, box: [9.5, 7.7, 75, 48.5] },
      { id: "status-lights", label: { en: "Status lights", hi: "स्टेटस लाइटें", hinglish: "Status lights" }, box: [32.2, 41.8, 33, 2.8] },
      { id: "wan-port", label: { en: "Internet (WAN) port", hi: "इंटरनेट (WAN) पोर्ट", hinglish: "Internet (WAN) port" }, box: [26.8, 59.2, 7, 9.3] },
      { id: "lan-ports", label: { en: "LAN ports", hi: "LAN पोर्ट", hinglish: "LAN ports" }, box: [37.6, 59.2, 27, 9.3] },
      { id: "power-port", label: { en: "Power port", hi: "पावर पोर्ट", hinglish: "Power port" }, box: [14.1, 60.2, 4.8, 7.3] },
      { id: "reset-button", label: { en: "Reset button", hi: "रीसेट बटन", hinglish: "Reset button" }, box: [21.3, 62, 2.4, 3.7] },
    ],
  },
  "server-rack": {
    id: "server-rack",
    name: { en: "Server rack", hi: "सर्वर रैक", hinglish: "Server rack" },
    viewBox: [600, 1100],
    parts: [
      { id: "servers", label: { en: "Servers", hi: "सर्वर", hinglish: "Servers" }, box: [15, 17.1, 70, 43.6] },
      { id: "network-switch", label: { en: "Network switch", hi: "नेटवर्क स्विच", hinglish: "Network switch" }, box: [15, 12, 70, 3.5] },
      { id: "patch-panel", label: { en: "Patch panel", hi: "पैच पैनल", hinglish: "Patch panel" }, box: [15, 4.5, 70, 3.3] },
      { id: "cables", label: { en: "Cables", hi: "केबल", hinglish: "Cables" }, box: [16.7, 6.9, 66.6, 7.1] },
      { id: "cooling-vents", label: { en: "Cooling vents", hi: "ठंडा रखने के छेद", hinglish: "Cooling vents (hawa ke chhed)" }, box: [15, 61.3, 70, 10.7] },
      { id: "ups", label: { en: "UPS (backup power)", hi: "UPS (बैकअप बिजली)", hinglish: "UPS (backup bijli)" }, box: [15, 76.4, 70, 14.3] },
    ],
  },
  "smart-speaker": {
    id: "smart-speaker",
    name: { en: "Smart speaker", hi: "स्मार्ट स्पीकर", hinglish: "Smart speaker" },
    viewBox: [600, 700],
    parts: [
      { id: "mic-array", label: { en: "Microphones", hi: "माइक्रोफ़ोन", hinglish: "Microphones" }, box: [32, 22.3, 36, 2.8] },
      { id: "light-ring", label: { en: "Light ring", hi: "लाइट रिंग", hinglish: "Light ring" }, box: [14.7, 19.1, 70.6, 18.9] },
      { id: "speaker-grille", label: { en: "Speaker grille", hi: "स्पीकर की जाली", hinglish: "Speaker ki jaali" }, box: [15, 38.3, 70, 50.8] },
      { id: "buttons", label: { en: "Buttons", hi: "बटन", hinglish: "Buttons" }, box: [33.3, 29.7, 33.4, 3.7] },
    ],
  },
  "ports-panel": {
    id: "ports-panel",
    name: { en: "Ports on a laptop", hi: "लैपटॉप के पोर्ट", hinglish: "Laptop ke ports" },
    viewBox: [1200, 350],
    parts: [
      { id: "usb-a", label: { en: "USB-A port", hi: "USB-A पोर्ट", hinglish: "USB-A port" }, box: [6.3, 41.8, 11.7, 16.4] },
      { id: "usb-c", label: { en: "USB-C port", hi: "USB-C पोर्ट", hinglish: "USB-C port" }, box: [23.2, 44.2, 8.7, 11.6] },
      { id: "hdmi", label: { en: "HDMI port", hi: "HDMI पोर्ट", hinglish: "HDMI port" }, box: [36.3, 41.8, 13.5, 16.4] },
      { id: "ethernet", label: { en: "Ethernet port", hi: "ईथरनेट पोर्ट", hinglish: "Ethernet port" }, box: [55.8, 30.6, 12.4, 38.8] },
      { id: "audio-jack", label: { en: "Audio jack", hi: "ऑडियो जैक", hinglish: "Audio jack" }, box: [72.1, 38.8, 6.6, 22.4] },
      { id: "charging-port", label: { en: "Charging port", hi: "चार्जिंग पोर्ट", hinglish: "Charging port" }, box: [84.7, 37, 7.8, 25.5] },
    ],
  },
  "phone-battery": {
    id: "phone-battery",
    name: { en: "Phone battery", hi: "फ़ोन की बैटरी", hinglish: "Phone ki battery" },
    viewBox: [700, 450],
    parts: [
      { id: "cell", label: { en: "Lithium-ion cell", hi: "लिथियम-आयन सेल", hinglish: "Lithium-ion cell" }, box: [11.1, 26.7, 77.8, 65.3] },
      { id: "protection-circuit", label: { en: "Protection circuit", hi: "सुरक्षा सर्किट", hinglish: "Protection circuit" }, box: [20.9, 14.2, 49.7, 12.9] },
      { id: "connector", label: { en: "Connector", hi: "कनेक्टर", hinglish: "Connector" }, box: [72.9, 4.9, 14.8, 13.3] },
    ],
  },
  "bulb-circuit": {
    id: "bulb-circuit",
    name: { en: "Bulb circuit", hi: "बल्ब का सर्किट", hinglish: "Bulb ka circuit" },
    viewBox: [1000, 600],
    parts: [
      { id: "cell", label: { en: "Cell (1.5 V)", hi: "सेल (1.5 V)", hinglish: "Cell (1.5 V)" }, box: [9.8, 63, 27.8, 14.7] },
      { id: "switch", label: { en: "Switch", hi: "स्विच", hinglish: "Switch" }, box: [43.6, 68, 18.8, 11.7] },
      { id: "bulb", label: { en: "Bulb", hi: "बल्ब", hinglish: "Bulb" }, box: [70, 29.2, 16, 50] },
      { id: "wires", label: { en: "Wires", hi: "तार", hinglish: "Wires (taar)" }, box: [10, 68, 76.5, 25.3] },
    ],
  },
  "breadboard-led": {
    id: "breadboard-led",
    name: { en: "LED on a breadboard", hi: "ब्रेडबोर्ड पर LED", hinglish: "Breadboard par LED" },
    viewBox: [1000, 650],
    parts: [
      { id: "breadboard", label: { en: "Breadboard", hi: "ब्रेडबोर्ड", hinglish: "Breadboard" }, box: [4.8, 22, 66.4, 66.8] },
      { id: "led", label: { en: "LED", hi: "LED", hinglish: "LED" }, box: [31.2, 45.5, 5.6, 15.4] },
      { id: "resistor", label: { en: "Resistor", hi: "रेज़िस्टर", hinglish: "Resistor" }, box: [20.4, 64.3, 13.2, 3.7] },
      { id: "battery", label: { en: "9 V battery", hi: "9 V बैटरी", hinglish: "9 V battery" }, box: [77.6, 43.7, 14.8, 44.3] },
      { id: "jumper-wires", label: { en: "Jumper wires", hi: "जंपर तार", hinglish: "Jumper wires" }, box: [20.2, 70.2, 16.8, 14.1] },
    ],
  },
  "microcontroller": {
    id: "microcontroller",
    name: { en: "Microcontroller board", hi: "माइक्रोकंट्रोलर बोर्ड", hinglish: "Microcontroller board" },
    viewBox: [900, 600],
    parts: [
      { id: "processor", label: { en: "Processor (the brain)", hi: "प्रोसेसर (दिमाग)", hinglish: "Processor (dimaag)" }, box: [49.8, 58.3, 38.2, 15.4] },
      { id: "usb-port", label: { en: "USB port", hi: "USB पोर्ट", hinglish: "USB port" }, box: [2.7, 19.3, 17.5, 20] },
      { id: "pins", label: { en: "Pins", hi: "पिन", hinglish: "Pins" }, box: [32.9, 14.3, 53.5, 6.4] },
      { id: "power-jack", label: { en: "Power jack", hi: "पावर जैक", hinglish: "Power jack" }, box: [1.8, 64.3, 16.4, 18.7] },
      { id: "reset-button", label: { en: "Reset button", hi: "रीसेट बटन", hinglish: "Reset button" }, box: [21.8, 16, 6, 9] },
      { id: "onboard-led", label: { en: "On-board LED", hi: "बोर्ड पर लगी LED", hinglish: "Board wali LED" }, box: [37.8, 23.7, 4, 4.3] },
    ],
  },
  "sensor-robot": {
    id: "sensor-robot",
    name: { en: "Robot car with sensors", hi: "सेंसर वाली रोबोट कार", hinglish: "Sensor wali robot car" },
    viewBox: [900, 650],
    parts: [
      { id: "ultrasonic-sensor", label: { en: "Ultrasonic sensor", hi: "अल्ट्रासोनिक सेंसर", hinglish: "Ultrasonic sensor" }, box: [76, 34.2, 9.8, 31.6] },
      { id: "line-sensors", label: { en: "Line sensors", hi: "लाइन सेंसर", hinglish: "Line sensors" }, box: [85.6, 28.9, 7.5, 42.2] },
      { id: "wheels", label: { en: "Wheels", hi: "पहिए", hinglish: "Wheels (pahiye)" }, box: [31.8, 14.2, 19.8, 71.6] },
      { id: "motors", label: { en: "Motors", hi: "मोटर", hinglish: "Motors" }, box: [32.9, 26.5, 23.1, 47] },
      { id: "controller-board", label: { en: "Controller board", hi: "कंट्रोलर बोर्ड", hinglish: "Controller board" }, box: [44, 39.7, 25.3, 20.6] },
      { id: "battery-pack", label: { en: "Battery pack", hi: "बैटरी पैक", hinglish: "Battery pack" }, box: [24, 38.2, 16.4, 23.6] },
    ],
  },
  "ceiling-fan": {
    id: "ceiling-fan",
    name: { en: "Ceiling fan", hi: "छत का पंखा", hinglish: "Ceiling fan (chhat ka pankha)" },
    viewBox: [900, 500],
    parts: [
      { id: "blades", label: { en: "Blades", hi: "पंखुड़ियाँ", hinglish: "Blades (pankhudiyan)" }, box: [2.4, 40.8, 95.2, 50.4] },
      { id: "motor-housing", label: { en: "Motor housing", hi: "मोटर का खोल", hinglish: "Motor ka khol" }, box: [39.1, 32, 21.8, 23.2] },
      { id: "rod", label: { en: "Rod", hi: "रॉड", hinglish: "Rod" }, box: [48, 2.8, 4, 31.6] },
      { id: "regulator", label: { en: "Regulator", hi: "रेगुलेटर", hinglish: "Regulator" }, box: [84, 69.2, 13.8, 26.8] },
    ],
  },
  "smart-tv": {
    id: "smart-tv",
    name: { en: "Smart TV", hi: "स्मार्ट टीवी", hinglish: "Smart TV" },
    viewBox: [1000, 700],
    parts: [
      { id: "screen", label: { en: "Screen", hi: "स्क्रीन", hinglish: "Screen" }, box: [7.2, 7.1, 85.6, 67.5] },
      { id: "microphone", label: { en: "Microphone", hi: "माइक्रोफ़ोन", hinglish: "Microphone" }, box: [48, 74.6, 5.8, 2.5] },
      { id: "remote", label: { en: "Remote", hi: "रिमोट", hinglish: "Remote" }, box: [69.2, 85.1, 24, 13.8] },
      { id: "stand", label: { en: "Stand", hi: "स्टैंड", hinglish: "Stand" }, box: [37.6, 75.4, 24.8, 13.5] },
    ],
  },
};
