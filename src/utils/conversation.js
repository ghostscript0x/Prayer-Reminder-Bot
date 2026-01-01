// Conversation state management
const conversationStates = new Map();

function setConversationState(userId, state, data = {}) {
    conversationStates.set(userId, { state, data, timestamp: Date.now() });
}

function getConversationState(userId) {
    const state = conversationStates.get(userId);
    if (state && Date.now() - state.timestamp > 5 * 60 * 1000) { // 5 minutes timeout
        conversationStates.delete(userId);
        return null;
    }
    return state;
}

function clearConversationState(userId) {
    conversationStates.delete(userId);
}

module.exports = {
    setConversationState,
    getConversationState,
    clearConversationState
};