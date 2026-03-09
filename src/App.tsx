/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { 
  Image as ImageIcon, 
  Type, 
  Video, 
  Send, 
  Loader2, 
  Upload, 
  X, 
  Facebook,
  Sparkles,
  Copy,
  CheckCircle2,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface GeneratedContent {
  caption: string;
  videoPrompt: string;
  imageUrl: string;
}

export default function App() {
  const [keywords, setKeywords] = useState('');
  const [ideas, setIdeas] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedContent | null>(null);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const generateContent = async () => {
    if (!keywords && !ideas && !image) return;

    setIsGenerating(true);
    setResult(null);

    try {
      let imagePart: any = null;
      if (image) {
        const base64 = await fileToBase64(image);
        imagePart = {
          inlineData: {
            mimeType: image.type,
            data: base64,
          },
        };
      }

      const promptText = `
        Berdasarkan input berikut:
        Katakunci: ${keywords}
        Ide: ${ideas}
        
        Tolong buatkan konten yang dioptimalkan untuk algoritma Facebook (SEO Facebook):
        1. Caption Facebook:
           - Mulai dengan "Hook" yang kuat (kalimat pembuka yang bikin orang berhenti scroll).
           - Gunakan katakunci secara natural di dalam teks.
           - Berikan struktur yang rapi dengan baris baru (line breaks) agar mudah dibaca.
           - Tambahkan Call to Action (CTA) yang jelas untuk mendorong interaksi (like, comment, share).
           - Akhiri dengan 3-5 hashtag yang relevan.
           - Gunakan emoji yang pas untuk meningkatkan engagement.
        2. Prompt video (9:16 aspect ratio) untuk AI video generator (seperti Luma, Kling, atau Runway). Deskripsikan visual, gerakan kamera, dan mood yang sesuai dengan ide tersebut.
        
        Format output harus JSON dengan key: "caption" dan "videoPrompt".
      `;

      // Generate Text Content
      const textResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: imagePart 
          ? { parts: [imagePart, { text: promptText }] }
          : { parts: [{ text: promptText }] },
        config: {
          responseMimeType: "application/json",
        }
      });

      const textData = JSON.parse(textResponse.text || '{}');

      // Generate Image Content
      const imagePrompt = `A high-quality, professional Facebook post image. Theme: ${keywords}. Idea: ${ideas}. Style: Modern, vibrant, and eye-catching. No text in the image.`;
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: imagePrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
          }
        }
      });

      let generatedImageUrl = '';
      for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          generatedImageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      setResult({
        caption: textData.caption || '',
        videoPrompt: textData.videoPrompt || '',
        imageUrl: generatedImageUrl,
      });
    } catch (error) {
      console.error("Error generating content:", error);
      alert("Terjadi kesalahan saat membuat konten. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const downloadVideoPrompt = () => {
    if (!result?.videoPrompt) return;
    const blob = new Blob([result.videoPrompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `video-prompt-${keywords.replace(/\s+/g, '-').toLowerCase() || 'content'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-[#1C1E21] font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-[#1877F2] p-1.5 rounded-lg">
              <Facebook className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">FB Content AI</h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Powered by Gemini
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Input Section */}
          <div className="md:col-span-5 space-y-6">
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-2">
                <Type className="w-4 h-4" /> Input Konten
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Katakunci</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: Kopi, Pagi, Semangat"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#1877F2] focus:border-transparent outline-none transition-all"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Ide / Konsep</label>
                  <textarea 
                    placeholder="Jelaskan ide kontenmu di sini..."
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[#1877F2] focus:border-transparent outline-none transition-all resize-none"
                    value={ideas}
                    onChange={(e) => setIdeas(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Referensi Gambar (Opsional)</label>
                  {!imagePreview ? (
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full aspect-video border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-500 hover:bg-gray-50 transition-colors"
                    >
                      <Upload className="w-8 h-8" />
                      <span className="text-sm">Klik untuk upload gambar</span>
                    </button>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden group">
                      <img src={imagePreview} alt="Preview" className="w-full aspect-video object-cover" />
                      <button 
                        onClick={removeImage}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    className="hidden" 
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </div>

                <button 
                  onClick={generateContent}
                  disabled={isGenerating || (!keywords && !ideas && !image)}
                  className="w-full bg-[#1877F2] hover:bg-[#166FE5] disabled:bg-gray-300 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Membuat Konten...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Generate Sekarang
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>

          {/* Result Section */}
          <div className="md:col-span-7 space-y-6">
            <AnimatePresence mode="wait">
              {!result && !isGenerating ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-dashed border-gray-300 text-gray-400"
                >
                  <Sparkles className="w-12 h-12 mb-4 text-gray-200" />
                  <p className="text-lg font-medium">Hasil akan muncul di sini</p>
                  <p className="text-sm">Isi input di sebelah kiri untuk memulai</p>
                </motion.div>
              ) : isGenerating ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 animate-pulse">
                      <div className="h-4 w-24 bg-gray-200 rounded mb-4" />
                      <div className="space-y-2">
                        <div className="h-3 w-full bg-gray-100 rounded" />
                        <div className="h-3 w-5/6 bg-gray-100 rounded" />
                        <div className="h-3 w-4/6 bg-gray-100 rounded" />
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  {/* FB Caption */}
                  <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 relative group">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-[#1877F2] uppercase flex items-center gap-2">
                        <Facebook className="w-4 h-4" /> Facebook Caption (SEO Optimized)
                      </h3>
                      <button 
                        onClick={() => copyToClipboard(result!.caption, 'caption')}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                        title="Copy Caption"
                      >
                        {copiedType === 'caption' ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>
                    <div className="prose prose-sm max-w-none text-[#1C1E21] whitespace-pre-wrap">
                      {result?.caption}
                    </div>
                  </section>

                  {/* Video Prompt */}
                  <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 relative group">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-purple-600 uppercase flex items-center gap-2">
                        <Video className="w-4 h-4" /> Video Prompt (9:16)
                      </h3>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={downloadVideoPrompt}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                          title="Download Video Prompt"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => copyToClipboard(result!.videoPrompt, 'video')}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                          title="Copy Video Prompt"
                        >
                          {copiedType === 'video' ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl text-sm font-mono text-gray-700 border border-gray-100">
                      {result?.videoPrompt}
                    </div>
                  </section>

                  {/* FB Image */}
                  <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                    <h3 className="text-sm font-semibold text-amber-600 uppercase mb-4 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" /> Gambar Post FB
                    </h3>
                    <div className="rounded-xl overflow-hidden shadow-inner bg-gray-100">
                      <img 
                        src={result?.imageUrl} 
                        alt="Generated Post" 
                        className="w-full aspect-square object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="mt-3 text-xs text-gray-400 text-center italic">
                      Gambar ini dibuat secara otomatis berdasarkan katakunci & ide Anda.
                    </p>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="max-w-4xl mx-auto px-4 mt-8 text-center text-gray-400 text-xs">
        <p>© 2024 FB Content AI. Dibuat untuk membantu kreativitasmu.</p>
      </footer>
    </div>
  );
}
