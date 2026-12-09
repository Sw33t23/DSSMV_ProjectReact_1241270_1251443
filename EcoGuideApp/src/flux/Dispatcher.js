class AppDispatcher {
  constructor() {
    this._callbacks = new Map();
    this._lastId = 1;
  }

  register(callback) {
    const id = `ID_${this._lastId++}`;
    this._callbacks.set(id, callback);
    return id;
  }

  unregister(id) {
    this._callbacks.delete(id);
  }

  dispatch(action) {
    if (!action || !action.type) {
      throw new Error('Flux Dispatcher: action precisa de um "type".');
    }

    for (const callback of this._callbacks.values()) {
      callback(action);
    }
  }
}

export const Dispatcher = new AppDispatcher();