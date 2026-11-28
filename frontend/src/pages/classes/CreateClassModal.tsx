import React, { useState, useEffect } from 'react';
import api from '../../api/api-client';
import { X, Loader2, Calendar, MapPin, Plus, Video, Save } from 'lucide-react';

import { motion } from 'framer-motion';
import { useAuth } from '../../context/auth-context';
import type { ApiError } from '../../types/api';
import type { ClassItem } from '../../types/class';
import type { Gym } from '../../types/gym';

// Entrenador vinculado a un gimnasio (GET /trainers/gym/:gymId)
interface GymTrainerOption {
  trainer: { id: string; user: { name: string; email?: string | null } };
}

interface CreateClassModalProps {
  onClose: () => void;
  onCreated: () => void;
  initialData?: ClassItem | null;
}

const toLocalInputValue = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

const CreateClassModal: React.FC<CreateClassModalProps> = ({ onClose, onCreated, initialData }) => {
  const { user } = useAuth();
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [trainers, setTrainers] = useState<GymTrainerOption[]>([]);
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    capacity: initialData?.capacity || 20,
    price: initialData?.price || 0,
    scheduledAt: initialData?.scheduledAt ? toLocalInputValue(initialData.scheduledAt) : '',
    durationMin: initialData?.durationMin || 60,
    classType: initialData?.classType || 'IN_PERSON',
    location: initialData?.location || '',
    gymId: initialData?.gymId || '',
    trainerId: initialData?.trainerId || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyGyms = async () => {
      try {
        let queryParam = '';
        if (user?.role === 'GYM_OWNER') {
          queryParam = `?ownerId=${user.id}`;
        } else if (user?.role === 'TRAINER') {
          queryParam = `?trainerUserId=${user.id}`;
        }
        const { data } = await api.get(`/gyms${queryParam}`);
        setGyms(data);
        if (data.length > 0) {
          const selectedGymId = initialData?.gymId || data[0].id;
          setFormData(prev => ({ ...prev, gymId: selectedGymId }));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchMyGyms();
  }, [user, initialData?.gymId]);

  useEffect(() => {
    if (!formData.gymId) return;
    const fetchGymTrainers = async () => {
      try {
        const { data } = await api.get(`/trainers/gym/${formData.gymId}`);
        setTrainers(data);
      } catch (err) {
        console.error('Error fetching trainers:', err);
      }
    };
    if (user?.role === 'GYM_OWNER' || user?.role === 'ADMIN') {
      fetchGymTrainers();
    }
  }, [formData.gymId, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { gymId, ...data } = formData;
      const payload = {
        ...data,
        price: Number(formData.price),
        capacity: Number(formData.capacity),
        durationMin: Number(formData.durationMin),
        scheduledAt: new Date(formData.scheduledAt).toISOString(),
      };
      
      if (initialData) {
        await api.patch(`/classes/${initialData.id}`, payload);
      } else {
        await api.post(`/classes/${gymId}`, payload);
      }

      onCreated();
      onClose();
    } catch (err) {
      setError((err as ApiError).response?.data?.message || 'Error al crear la clase');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card w-full max-w-2xl bg-slate-900 border-white/10 p-8 relative max-h-[90vh] overflow-y-auto"
      >
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
          <X />
        </button>

        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <Calendar className="text-primary-light" /> {initialData ? 'Editar Clase' : 'Nueva Clase'}
        </h2>

        {error && <div className="bg-red-500/10 border-red-500/20 p-4 border rounded-xl text-red-400 text-sm mb-6">{error}</div>}

        {gyms.length === 0 && (
          <div className="bg-amber-500/10 border-amber-500/20 p-4 border rounded-xl text-amber-400 text-sm mb-6">
            ⚠️ <strong>Sin sedes vinculadas:</strong> No estás registrado en el staff de ningún gimnasio todavía. Pídele al dueño de tu gimnasio que te vincule antes de poder crear clases.
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Gimnasio</label>
              <select 
                required
                value={formData.gymId}
                onChange={e => setFormData({ ...formData, gymId: e.target.value })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
              >
                <option value="" disabled className="bg-slate-900 text-slate-400">Selecciona un gimnasio</option>
                {gyms.map(g => <option key={g.id} value={g.id} className="bg-slate-900 text-white">{g.name}</option>)}
              </select>
            </div>

            {(user?.role === 'GYM_OWNER' || user?.role === 'ADMIN') && (
              <div className="space-y-2">
                <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Entrenador (Staff)</label>
                <select 
                  value={formData.trainerId}
                  onChange={e => setFormData({ ...formData, trainerId: e.target.value })}
                  className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
                >
                  <option value="" className="bg-slate-900 text-slate-400">-- Sin Entrenador Asignado --</option>
                  {trainers.map(t => (
                    <option key={t.trainer.id} value={t.trainer.id} className="bg-slate-900 text-white">
                      {t.trainer.user.name}
                      {t.trainer.user.email ? ` (${t.trainer.user.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Título de la Clase</label>
              <input 
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
                placeholder="Ej: Yoga para principiantes"
              />
            </div>

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Descripción</label>
              <textarea 
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none min-h-[100px]"
                placeholder="Describe qué harán en la clase..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Capacidad</label>
                <input 
                  type="number"
                  value={formData.capacity}
                  onChange={e => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  className="bg-white/5 border-white/10 w-full py-3 px-4 border rounded-xl text-white outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Duración (min)</label>
                <input 
                  type="number"
                  value={formData.durationMin}
                  onChange={e => setFormData({ ...formData, durationMin: Number(e.target.value) })}
                  className="bg-white/5 border-white/10 w-full py-3 px-4 border rounded-xl text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Tipo de Clase</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  type="button"
                  onClick={() => setFormData({ ...formData, classType: 'IN_PERSON' })}
                  className={`py-3 px-4 rounded-xl border transition-all text-sm font-bold flex items-center justify-center gap-2 ${
                    formData.classType === 'IN_PERSON' ? 'bg-primary/20 border-primary-light text-primary-light' : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  <MapPin className="w-4 h-4" /> Presencial
                </button>
                <button 
                  type="button"
                  onClick={() => setFormData({ ...formData, classType: 'ONLINE' })}
                  className={`py-3 px-4 rounded-xl border transition-all text-sm font-bold flex items-center justify-center gap-2 ${
                    formData.classType === 'ONLINE' ? 'bg-secondary/20 border-secondary-light text-secondary-light' : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  <Video className="w-4 h-4" /> Online
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Ubicación / Link</label>
              <input 
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
                placeholder={formData.classType === 'ONLINE' ? 'Enlace de Zoom/Meets' : 'Sala 1, Piso 2'}
              />
            </div>

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Fecha y Hora</label>
              <input 
                required
                type="datetime-local"
                value={formData.scheduledAt}
                onChange={e => setFormData({ ...formData, scheduledAt: e.target.value })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wider">Precio ($)</label>
              <input 
                type="number"
                value={formData.price}
                onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                className="bg-white/5 border-white/10 focus:border-primary-light w-full py-3 px-4 border rounded-xl text-white outline-none"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading || gyms.length === 0}
              className={`w-full py-4 mt-6 flex items-center justify-center gap-2 relative overflow-hidden active:scale-[0.98] rounded-xl font-bold transition-all ${
                gyms.length === 0 ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5' : 'btn-primary'
              }`}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <> {initialData ? <Save className="w-5 h-5" /> : <Plus className="w-5 h-5" />} <span>{initialData ? 'Guardar Cambios' : 'Crear Clase'}</span> </>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default CreateClassModal;
