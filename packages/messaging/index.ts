import amqp from "amqplib";

export const EVENT_EXCHANGE = "pariksha.events";
export const DEAD_LETTER_EXCHANGE = "pariksha.dlx";

export async function connectMessaging() {
  const user = encodeURIComponent(process.env.RABBITMQ_USER ?? "guest");
  const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD ?? "guest");
  const host = process.env.RABBITMQ_HOST ?? "localhost";
  const port = process.env.RABBITMQ_PORT ?? "5672";

  const url = `amqp://${user}:${password}@${host}:${port}`;

  const connection = await amqp.connect(url);
  const channel = await connection.createChannel();

  await channel.assertExchange(EVENT_EXCHANGE, "topic", {
    durable: true
  });

  await channel.assertExchange(DEAD_LETTER_EXCHANGE, "direct", {
    durable: true
  });

  console.log("RabbitMQ connected successfully");

  return { connection, channel };
}

export async function publishEvent(
  channel: Awaited<ReturnType<typeof connectMessaging>>["channel"],
  routingKey: string,
  payload: Record<string, unknown>
) {
  const message = Buffer.from(JSON.stringify(payload));

  const published = channel.publish(
    EVENT_EXCHANGE,
    routingKey,
    message,
    {
      persistent: true,
      contentType: "application/json",
      timestamp: Date.now()
    }
  );

  if (!published) {
    await new Promise<void>((resolve) => {
      channel.once("drain", resolve);
    });
  }

  console.log(`Event published: ${routingKey}`);
}
