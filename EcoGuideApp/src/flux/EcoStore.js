import { Dispatcher } from './Dispatcher';
import { ActionTypes } from './ActionTypes';

class EcoStoreClass {
  constructor() {
    this._listeners = new Set();
    this._state = {
      currentUser: null,
      leaderboard: [],
      ecopontos: [],
      selectedEcoponto: null,
      records: [],
      loading: false,
      error: null,
    };

    this._dispatchToken = Dispatcher.register(this._handleAction.bind(this));
  }

  _emitChange() {
    for (const listener of this._listeners) {
      listener();
    }
  }

  addChangeListener(listener) {
    this._listeners.add(listener);
  }

  removeChangeListener(listener) {
    this._listeners.delete(listener);
  }

  getState() {
    return this._state;
  }

  _handleAction(action) {
    switch (action.type) {
      case ActionTypes.APP_LOADING:
        this._state = { ...this._state, loading: true, error: null };
        this._emitChange();
        break;

      case ActionTypes.APP_ERROR:
        this._state = { ...this._state, loading: false, error: action.payload };
        this._emitChange();
        break;

      case ActionTypes.CLEAR_ERROR:
        this._state = { ...this._state, error: null };
        this._emitChange();
        break;

      case ActionTypes.AUTH_SUCCESS:
        this._state = {
          ...this._state,
          loading: false,
          error: null,
          currentUser: action.payload,
        };
        this._emitChange();
        break;

      case ActionTypes.AUTH_LOGOUT:
        this._state = {
          ...this._state,
          currentUser: null,
          records: [],
          selectedEcoponto: null,
          error: null,
        };
        this._emitChange();
        break;

      case ActionTypes.USER_POINTS_UPDATED:
        this._state = {
          ...this._state,
          currentUser: this._state.currentUser
            ? { ...this._state.currentUser, total_points: action.payload }
            : null,
        };
        this._emitChange();
        break;

      case ActionTypes.LEADERBOARD_LOADED:
        this._state = {
          ...this._state,
          loading: false,
          leaderboard: action.payload || [],
        };
        this._emitChange();
        break;

      case ActionTypes.ECOPONTOS_LOADED:
        this._state = {
          ...this._state,
          loading: false,
          ecopontos: action.payload || [],
        };
        this._emitChange();
        break;

      case ActionTypes.ECOPONTO_SELECTED:
        this._state = {
          ...this._state,
          selectedEcoponto: action.payload,
        };
        this._emitChange();
        break;

      case ActionTypes.RECORDS_LOADED:
        this._state = {
          ...this._state,
          loading: false,
          records: action.payload || [],
        };
        this._emitChange();
        break;

      case ActionTypes.RECORD_CREATED:
        this._state = {
          ...this._state,
          loading: false,
          error: null,
          records: [action.payload, ...this._state.records],
        };
        this._emitChange();
        break;

      case ActionTypes.RECORD_UPDATED:
        this._state = {
          ...this._state,
          loading: false,
          error: null,
          records: this._state.records.map((rec) =>
            rec.id === action.payload.id ? action.payload : rec
          ),
        };
        this._emitChange();
        break;

      case ActionTypes.RECORD_DELETED:
        this._state = {
          ...this._state,
          loading: false,
          error: null,
          records: this._state.records.filter((rec) => rec.id !== action.payload),
        };
        this._emitChange();
        break;

      default:
        break;
    }
  }
}

export const EcoStore = new EcoStoreClass();