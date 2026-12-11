import { Dispatcher } from './Dispatcher';
import { ActionTypes } from './ActionTypes';
import { supabase } from '../services/supabase';
import {
  buildRecycleRecordPayload,
  calculateSacksPoints,
  getDistanceKm,
  searchNearbyEcopontosFromMaps,
} from '../domain/ecoRules';
import { EcoStore } from './EcoStore';

const SESSION_USER_ID_KEY = 'ecoguide_session_user_id';

function saveSessionUserId(userId) {
  try {
    if (userId !== null && userId !== undefined) {
      localStorage.setItem(SESSION_USER_ID_KEY, String(userId));
    } else {
      localStorage.removeItem(SESSION_USER_ID_KEY);
    }
  } catch (_) {
    // Ignora caso o storage não esteja disponível
  }
}

function readSessionUserId() {
  try {
    return localStorage.getItem(SESSION_USER_ID_KEY);
  } catch (_) {
    return null;
  }
}

export const EcoActions = {
  clearError() {
    Dispatcher.dispatch({ type: ActionTypes.CLEAR_ERROR });
  },

  async restoreSession() {
    const savedId = readSessionUserId();
    if (!savedId) {
      return false;
    }

    const numericId = /^\d+$/.test(String(savedId)) ? Number(savedId) : savedId;
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', numericId)
      .maybeSingle();

    if (error || !data) {
      saveSessionUserId(null);
      Dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
      return false;
    }

    Dispatcher.dispatch({ type: ActionTypes.AUTH_SUCCESS, payload: data });
    await Promise.all([
      this.fetchEcopontos(),
      this.fetchUserRecords(data.id),
      this.fetchLeaderboard(),
    ]);
    return true;
  },

  async login(username, password) {
    const cleanUser = (username || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanUser || !cleanPass) {
      Dispatcher.dispatch({
        type: ActionTypes.APP_ERROR,
        payload: 'Preenche utilizador e palavra-passe.',
      });
      return false;
    }

    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', cleanUser)
      .eq('password', cleanPass)
      .maybeSingle();

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return false;
    }

    if (!data) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: 'Credenciais inválidas.' });
      return false;
    }

    saveSessionUserId(data.id);
    Dispatcher.dispatch({ type: ActionTypes.AUTH_SUCCESS, payload: data });
    await Promise.all([
      this.fetchEcopontos(),
      this.fetchUserRecords(data.id),
      this.fetchLeaderboard(),
    ]);
    return true;
  },

  async register(username, password) {
    const cleanUser = (username || '').trim();
    const cleanPass = (password || '').trim();

    if (!cleanUser || !cleanPass) {
      Dispatcher.dispatch({
        type: ActionTypes.APP_ERROR,
        payload: 'Preenche utilizador e palavra-passe.',
      });
      return false;
    }

    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('username', cleanUser)
      .maybeSingle();

    if (existing) {
      Dispatcher.dispatch({
        type: ActionTypes.APP_ERROR,
        payload: 'Esse nome de utilizador já existe.',
      });
      return false;
    }

    const { data, error } = await supabase
      .from('users')
      .insert([{ username: cleanUser, password: cleanPass, total_points: 0 }])
      .select()
      .single();

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return false;
    }

    saveSessionUserId(data.id);
    Dispatcher.dispatch({ type: ActionTypes.AUTH_SUCCESS, payload: data });
    await Promise.all([
      this.fetchEcopontos(),
      this.fetchUserRecords(data.id),
      this.fetchLeaderboard(),
    ]);
    return true;
  },

  logout() {
    saveSessionUserId(null);
    Dispatcher.dispatch({ type: ActionTypes.AUTH_LOGOUT });
  },

  async fetchLeaderboard() {
    const { data, error } = await supabase
      .from('users')
      .select('id, username, total_points')
      .order('total_points', { ascending: false });

    if (!error && data) {
      Dispatcher.dispatch({ type: ActionTypes.LEADERBOARD_LOADED, payload: data });
    }
  },

  async fetchEcopontos() {
    const { data, error } = await supabase
      .from('ecopontos')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return;
    }

    Dispatcher.dispatch({ type: ActionTypes.ECOPONTOS_LOADED, payload: data || [] });
  },

  async fetchNearbyEcopontos(latitude, longitude, radiusMeters = 5000) {
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const externalNearby = await searchNearbyEcopontosFromMaps(
      latitude,
      longitude,
      radiusMeters
    );

    const dbEcopontos = (EcoStore.getState().ecopontos || [])
      .filter((ep) => !ep.external)
      .map((ep) => ({
        ...ep,
        distanceKm: getDistanceKm(
          latitude,
          longitude,
          Number(ep.latitude),
          Number(ep.longitude)
        ),
      }));

    const combined = [...externalNearby];
    for (const dbEp of dbEcopontos) {
      const tooCloseToExternal = combined.some(
        (ext) => getDistanceKm(ext.latitude, ext.longitude, dbEp.latitude, dbEp.longitude) < 0.03
      );
      if (!tooCloseToExternal && dbEp.distanceKm <= radiusMeters / 1000) {
        combined.push(dbEp);
      }
    }

    combined.sort((a, b) => a.distanceKm - b.distanceKm);

    Dispatcher.dispatch({
      type: ActionTypes.ECOPONTOS_LOADED,
      payload:
        combined.length > 0
          ? combined
          : dbEcopontos.sort((a, b) => a.distanceKm - b.distanceKm),
    });

    return combined;
  },

  selectEcoponto(ecoponto) {
    Dispatcher.dispatch({ type: ActionTypes.ECOPONTO_SELECTED, payload: ecoponto });
  },

  async fetchUserRecords(userId) {
    if (!userId) return;
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const { data, error } = await supabase
      .from('recycle_records')
      .select('*, ecopontos(name)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return;
    }

    Dispatcher.dispatch({ type: ActionTypes.RECORDS_LOADED, payload: data || [] });
  },

  async createRecycleRecord({ sacksYellow, sacksGreen, sacksBlue, ecopontoId }) {
    const currentUser = EcoStore.getState().currentUser;
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    try {
      const validEcopontoId =
        typeof ecopontoId === 'number' || /^\d+$/.test(String(ecopontoId || ''))
          ? Number(ecopontoId)
          : null;

      const payload = buildRecycleRecordPayload({
        sacksYellow,
        sacksGreen,
        sacksBlue,
        userId: currentUser?.id,
        ecopontoId: validEcopontoId,
      });

      const { data, error } = await supabase
        .from('recycle_records')
        .insert([payload])
        .select('*, ecopontos(name)')
        .single();

      if (error) {
        Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
        return false;
      }

      const newTotalPoints = (Number(currentUser.total_points) || 0) + payload.points_earned;
      await supabase
        .from('users')
        .update({ total_points: newTotalPoints })
        .eq('id', currentUser.id);

      Dispatcher.dispatch({ type: ActionTypes.RECORD_CREATED, payload: data });
      Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: newTotalPoints });
      await this.fetchLeaderboard();
      return true;
    } catch (err) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: err.message });
      return false;
    }
  },

  async updateRecycleRecord(record, { sacksYellow, sacksGreen, sacksBlue }) {
    const currentUser = EcoStore.getState().currentUser;
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const y = Math.max(0, parseInt(sacksYellow, 10) || 0);
    const g = Math.max(0, parseInt(sacksGreen, 10) || 0);
    const b = Math.max(0, parseInt(sacksBlue, 10) || 0);

    if (y + g + b <= 0) {
      Dispatcher.dispatch({
        type: ActionTypes.APP_ERROR,
        payload: 'O registo tem de ter pelo menos 1 saco.',
      });
      return false;
    }

    const newPoints = calculateSacksPoints({ sacksYellow: y, sacksGreen: g, sacksBlue: b });
    const diff = newPoints - (Number(record.points_earned) || 0);

    const { data, error } = await supabase
      .from('recycle_records')
      .update({
        sacks_yellow: y,
        sacks_green: g,
        sacks_blue: b,
        points_earned: newPoints,
      })
      .eq('id', record.id)
      .select('*, ecopontos(name)')
      .single();

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return false;
    }

    if (currentUser) {
      const updatedUserPoints = Math.max(0, (Number(currentUser.total_points) || 0) + diff);
      await supabase
        .from('users')
        .update({ total_points: updatedUserPoints })
        .eq('id', currentUser.id);

      Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: updatedUserPoints });
      await this.fetchLeaderboard();
    }

    Dispatcher.dispatch({ type: ActionTypes.RECORD_UPDATED, payload: data });
    return true;
  },

  async deleteRecycleRecord(record) {
    const currentUser = EcoStore.getState().currentUser;
    Dispatcher.dispatch({ type: ActionTypes.APP_LOADING });

    const { error } = await supabase.from('recycle_records').delete().eq('id', record.id);

    if (error) {
      Dispatcher.dispatch({ type: ActionTypes.APP_ERROR, payload: error.message });
      return false;
    }

    if (currentUser) {
      const updatedUserPoints = Math.max(
        0,
        (Number(currentUser.total_points) || 0) - (Number(record.points_earned) || 0)
      );
      await supabase
        .from('users')
        .update({ total_points: updatedUserPoints })
        .eq('id', currentUser.id);

      Dispatcher.dispatch({ type: ActionTypes.USER_POINTS_UPDATED, payload: updatedUserPoints });
      await this.fetchLeaderboard();
    }

    Dispatcher.dispatch({ type: ActionTypes.RECORD_DELETED, payload: record.id });
    return true;
  },
};