import { Dispatcher } from './Dispatcher';
import { ActionTypes } from './ActionTypes';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { buildRecyclingPayload } from '../domain/ecoRules';

const TABLE_NAME = 'recycling_records'; // Ajusta para o nome exato da tua tabela no Supabase

export const RecycleActions = {
  async fetchRecords() {
    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_LOADING });

    if (!isSupabaseConfigured) {
      Dispatcher.dispatch({
        type: ActionTypes.RECYCLE_LOAD_SUCCESS,
        payload: [],
      });
      return;
    }

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_ERROR, payload: error.message });
      return;
    }

    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_LOAD_SUCCESS, payload: data || [] });
  },

  async createRecord(input) {
    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_LOADING });

    try {
      const payload = buildRecyclingPayload(input);

      if (!isSupabaseConfigured) {
        const localRecord = { id: `local_${Date.now()}`, ...payload };
        Dispatcher.dispatch({
          type: ActionTypes.RECYCLE_CREATE_SUCCESS,
          payload: localRecord,
        });
        return;
      }

      const { data, error } = await supabase
        .from(TABLE_NAME)
        .insert([payload])
        .select()
        .single();

      if (error) {
        Dispatcher.dispatch({ type: ActionTypes.RECYCLE_ERROR, payload: error.message });
        return;
      }

      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_CREATE_SUCCESS, payload: data });
    } catch (err) {
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_ERROR, payload: err.message });
    }
  },

  async updateRecord(id, updates) {
    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_LOADING });

    if (!isSupabaseConfigured || String(id).startsWith('local_')) {
      const current = RecycleStoreSafeGet(id);
      const merged = { ...current, ...updates, id };
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_UPDATE_SUCCESS, payload: merged });
      return;
    }

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_ERROR, payload: error.message });
      return;
    }

    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_UPDATE_SUCCESS, payload: data });
  },

  async deleteRecord(id) {
    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_LOADING });

    if (!isSupabaseConfigured || String(id).startsWith('local_')) {
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_DELETE_SUCCESS, payload: id });
      return;
    }

    const { error } = await supabase.from(TABLE_NAME).delete().eq('id', id);

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.RECYCLE_ERROR, payload: error.message });
      return;
    }

    Dispatcher.dispatch({ type: ActionTypes.RECYCLE_DELETE_SUCCESS, payload: id });
  },
};

function RecycleStoreSafeGet(id) {
  // Evita dependência circular direta no topo; lê o estado atual quando necessário
  const { RecycleStore } = require('./RecycleStore');
  return RecycleStore.getState().records.find((r) => r.id === id) || {};
}