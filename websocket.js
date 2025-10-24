const { WebSocketServer } = require("ws");

let wss;

// This will store our client subscriptions.
// Structure: { "ticketId": Set<WebSocketClient> }
// We use a Set to automatically handle duplicate clients.
const ticketSubscriptions = {};

// The function that your controllers will call to send updates.
function broadcastToTicketRoom(ticketId, message) {
  const subscribers = ticketSubscriptions[ticketId];
  if (subscribers) {
    const messageString = JSON.stringify(message);
    console.log(
      `Broadcasting to room ${ticketId} for ${subscribers.size} clients.`
    );

    subscribers.forEach((client) => {
      // Check if the connection is still open before sending
      if (client.readyState === client.OPEN) {
        client.send(messageString);
      }
    });
  }
}

// The main initialization function
function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: "/websocket" });

  wss.on("connection", (ws) => {
    console.log("Client connected to WebSocket");

    ws.on("message", (message) => {
      try {
        const data = JSON.parse(message);

        // The client sends this message to subscribe to a specific ticket's updates
        if (data.type === "SUBSCRIBE_TO_TICKET" && data.ticketId) {
          const ticketId = data.ticketId;

          // Create a new subscription room (Set) if it doesn't exist
          if (!ticketSubscriptions[ticketId]) {
            ticketSubscriptions[ticketId] = new Set();
          }

          // Add this client to the room
          ticketSubscriptions[ticketId].add(ws);
          console.log(`Client subscribed to ticket room: ${ticketId}`);

          // Store the room this client is in, so we can clean up on disconnect
          ws.subscribedTicketId = ticketId;
        }
      } catch (e) {
        console.error("WebSocket: Invalid message format.");
      }
    });

    ws.on("close", () => {
      console.log("Client disconnected");
      // When a client disconnects, remove them from the subscription room
      const ticketId = ws.subscribedTicketId;
      if (ticketId && ticketSubscriptions[ticketId]) {
        ticketSubscriptions[ticketId].delete(ws);
        // If the room is now empty, delete it to save memory
        if (ticketSubscriptions[ticketId].size === 0) {
          delete ticketSubscriptions[ticketId];
          console.log(`Cleaned up empty room: ${ticketId}`);
        }
      }
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });

  console.log("WebSocket server initialized and path is /websocket");
}

module.exports = {
  initWebSocket,
  broadcastToTicketRoom,
};
