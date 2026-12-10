import React from 'react';
import { TikTokVideo } from '../types';
import { Play, Eye, ExternalLink } from 'lucide-react';

interface TikTokFeedProps {
  handle?: string;
  videos?: TikTokVideo[];
}

export const TikTokFeed: React.FC<TikTokFeedProps> = ({ handle, videos }) => {
  if (!handle && (!videos || videos.length === 0)) return null;

  const cleanHandle = handle ? (handle.startsWith('@') ? handle : `@${handle}`) : '@maison_sika_lome';
  const tiktokUrl = `https://www.tiktok.com/${cleanHandle}`;

  return (
    <div className="space-y-4 pt-4 border-t border-[#262422]">
      {/* TikTok Profile Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#1F1D1B] border border-[#3A3632] flex items-center justify-center text-sm shadow-xs">
            🎵
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-xs text-white tracking-wide">
                Coulisses & Savoir-Faire TikTok
              </span>
            </div>
            <a
              href={tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-[#0F7A4C] hover:underline flex items-center gap-1"
            >
              <span>{cleanHandle}</span>
              <ExternalLink className="w-3 h-3 inline" />
            </a>
          </div>
        </div>

        <a
          href={tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs px-3 py-1.5 rounded-lg bg-[#24211E] hover:bg-[#2F2B27] text-white border border-[#3A352F] transition-colors flex items-center gap-1"
        >
          <span>S'abonner</span>
        </a>
      </div>

      {/* Videos Grid */}
      {videos && videos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {videos.map((vid) => (
            <div
              key={vid.id}
              className="group relative aspect-9/16 rounded-xl overflow-hidden bg-[#1A1816] border border-[#2D2A26] shadow-sm cursor-pointer"
              onClick={() => window.open(tiktokUrl, '_blank')}
            >
              {vid.videoThumbnail && (
                <img
                  src={vid.videoThumbnail}
                  alt={vid.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                  loading="lazy"
                />
              )}

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30"></div>

              {/* Play Badge */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/40 shadow-lg">
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </div>
              </div>

              {/* Views & Duration */}
              <div className="absolute top-2 left-2 flex items-center gap-1 text-[10px] text-white/90 bg-black/60 px-1.5 py-0.5 rounded">
                <Eye className="w-3 h-3 text-[#0F7A4C]" />
                <span>{vid.views}</span>
              </div>

              <div className="absolute top-2 right-2 text-[10px] text-white/80 bg-black/60 px-1.5 py-0.5 rounded">
                {vid.duration}
              </div>

              {/* Title */}
              <div className="absolute bottom-2 inset-x-2">
                <p className="text-[11px] font-medium text-white line-clamp-2 leading-tight">
                  {vid.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
