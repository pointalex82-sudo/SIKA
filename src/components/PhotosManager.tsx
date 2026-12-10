import React, { useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, User } from 'lucide-react';
import { Account, Artisan, InstagramPost } from '../types';
import { Field, UploadTile } from './ui';
import { fileToDataUrl, uid } from '../utils/storage';

interface Props {
  account: Account | null;
  providerArtisan?: Artisan;
  onLogin: () => void;
  onUpdateAvatar: (dataUrl: string) => void;
  onUpdateCover: (artisanId: string, dataUrl: string) => void;
  onAddPortfolioPhoto: (artisanId: string, post: InstagramPost) => void;
  onRemovePortfolioPhoto: (artisanId: string, postId: string) => void;
}

export const PhotosManager: React.FC<Props> = ({
  account,
  providerArtisan,
  onLogin,
  onUpdateAvatar,
  onUpdateCover,
  onAddPortfolioPhoto,
  onRemovePortfolioPhoto,
}) => {
  const [newPhoto, setNewPhoto] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTag, setNewTag] = useState('Réalisation');

  const currentAvatar =
    account?.role === 'client'
      ? account.avatar
      : account?.role === 'provider'
      ? providerArtisan?.avatar || account.avatar
      : '';

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerArtisan || !newPhoto) return;

    onAddPortfolioPhoto(providerArtisan.id, {
      id: uid('ig'),
      image: newPhoto,
      title: newTitle.trim() || 'Nouvelle photo',
      likes: 0,
      comments: 0,
      tag: newTag.trim() || 'Galerie',
      isCoutureModel: providerArtisan.category === 'couture',
    });

    setNewPhoto('');
    setNewTitle('');
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-[#0B4631] via-[#0F6848] to-[#17463C] text-white p-7 sm:p-9 shadow-lg flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-white/15 text-[#FFE596] px-3 py-1 rounded-full">
            Gestion des photos
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-3">Onglet + · Ajouter ou retirer des photos</h1>
          <p className="text-sm sm:text-base text-white/85 mt-1">
            Ajoutez ou retirez librement votre photo de profil et les photos de votre espace à tout moment.
          </p>
        </div>
      </div>

      {!account ? (
        <div className="card p-10 text-center max-w-lg mx-auto space-y-4">
          <div className="w-14 h-14 rounded-full bg-paper border border-line mx-auto flex items-center justify-center">
            <User className="w-6 h-6 text-ink" />
          </div>
          <h2 className="text-2xl font-extrabold">Connectez-vous pour gérer vos photos</h2>
          <p className="text-sm text-muted">
            Inscrivez-vous en quelques secondes avec votre e-mail, votre code et une photo de vous.
          </p>
          <button onClick={onLogin} className="btn-ink mx-auto">
            <Plus className="w-4 h-4" /> Connexion / Inscription
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 1. Photo de soi / Profil */}
          <section className="card p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold">Ma photo de profil</h2>
                <p className="text-sm text-muted">Vous pouvez la remplacer ou la retirer à tout moment.</p>
              </div>
              {currentAvatar && (
                <button
                  type="button"
                  onClick={() => onUpdateAvatar('')}
                  className="btn-ghost !py-2 !px-4 !text-xs !text-danger"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Retirer
                </button>
              )}
            </div>

            <div className="max-w-sm">
              <UploadTile
                label={currentAvatar ? 'Photo de profil active' : '+ Ajouter une photo de soi'}
                hint="Cliquez pour importer depuis votre appareil"
                value={currentAvatar || ''}
                aspect="aspect-[4/3]"
                capture
                onFile={async (f) => onUpdateAvatar(await fileToDataUrl(f, 600))}
                onRemove={currentAvatar ? () => onUpdateAvatar('') : undefined}
              />
            </div>
          </section>

          {/* 2. Section Maison (Prestataire) */}
          {account.role === 'provider' && providerArtisan && (
            <>
              <section className="card p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold">Photo de couverture de la Maison</h2>
                    <p className="text-sm text-muted">Affichée sur votre carte dans l’annuaire public.</p>
                  </div>
                  {providerArtisan.coverImage && (
                    <button
                      type="button"
                      onClick={() => onUpdateCover(providerArtisan.id, '')}
                      className="btn-ghost !py-2 !px-4 !text-xs !text-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Retirer
                    </button>
                  )}
                </div>

                <div className="max-w-md">
                  <UploadTile
                    label={providerArtisan.coverImage ? 'Couverture active' : '+ Ajouter une photo de couverture'}
                    hint="Format paysage recommandé"
                    value={providerArtisan.coverImage || ''}
                    aspect="aspect-[16/9]"
                    onFile={async (f) => onUpdateCover(providerArtisan.id, await fileToDataUrl(f, 900))}
                    onRemove={providerArtisan.coverImage ? () => onUpdateCover(providerArtisan.id, '') : undefined}
                  />
                </div>
              </section>

              <section className="card p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold">Galerie & Réalisations ({providerArtisan.instagramFeed.length})</h2>
                  <p className="text-sm text-muted">Ajoutez de nouvelles photos ou supprimez celles déjà publiées.</p>
                </div>

                <form onSubmit={handleAddPost} className="grid sm:grid-cols-[240px_1fr] gap-5 p-5 rounded-2xl bg-paper border border-line">
                  <UploadTile
                    label="+ Ajouter une photo"
                    hint="Importer une photo"
                    value={newPhoto}
                    aspect="aspect-square"
                    onFile={async (f) => setNewPhoto(await fileToDataUrl(f, 900))}
                    onRemove={newPhoto ? () => setNewPhoto('') : undefined}
                  />

                  <div className="flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <Field label="Titre / Description (optionnel)">
                        <input
                          type="text"
                          className="field"
                          placeholder="Ex : Création sur-mesure"
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                        />
                      </Field>
                      <Field label="Catégorie (optionnel)">
                        <input
                          type="text"
                          className="field"
                          placeholder="Ex : Couture, Coiffure…"
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                        />
                      </Field>
                    </div>
                    <div className="flex justify-end">
                      <button type="submit" disabled={!newPhoto} className="btn-ink">
                        <Plus className="w-4 h-4" /> Publier la photo
                      </button>
                    </div>
                  </div>
                </form>

                {providerArtisan.instagramFeed.length === 0 ? (
                  <div className="p-10 text-center rounded-2xl border border-dashed border-line text-muted">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-60" />
                    <p className="font-semibold text-ink">Aucune photo publiée</p>
                    <p className="text-xs mt-1">Utilisez le bloc « + Ajouter une photo » ci-dessus quand vous le souhaitez.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {providerArtisan.instagramFeed.map((post) => (
                      <div key={post.id} className="rounded-2xl overflow-hidden bg-white border border-line group relative">
                        <div className="relative aspect-square bg-paper">
                          {post.image ? (
                            <img src={post.image} alt={post.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted">
                              <ImageIcon className="w-6 h-6" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemovePortfolioPhoto(providerArtisan.id, post.id)}
                            className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-ink/85 hover:bg-danger text-white text-[11px] font-semibold flex items-center gap-1 shadow-md transition"
                          >
                            <Trash2 className="w-3 h-3" /> Retirer
                          </button>
                        </div>
                        <div className="p-3">
                          <div className="text-xs font-bold truncate">{post.title}</div>
                          <div className="text-[11px] text-muted">{post.tag}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </main>
  );
};

