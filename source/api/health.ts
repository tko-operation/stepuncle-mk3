/**
 * STEPUNCLE_CORE_V4 health endpoint for the static web build.
 *
 * The instrument itself runs entirely in the browser (Web Audio + localStorage), so the
 * database and Redis are optional services. This route answers the exact shape the UI
 * expects, which is why the header no longer reports a lost heartbeat on a deploy that
 * has no database attached.
 */
type HealthResponse = {
  ok: boolean;
  engine: string;
  version: string;
  storage: 'browser-local' | 'mongo';
  mongo: boolean;
  redis: boolean;
  lightning: { configured: boolean; hardware: string };
  time: string;
};

export default function handler(_req: any, res: any) {
  const payload: HealthResponse = {
    ok: true,
    engine: 'STEPUNCLE_CORE_V4',
    version: '4.2.0',
    storage: 'browser-local',
    mongo: false,
    redis: false,
    lightning: { configured: false, hardware: 'LOCAL_CPU' },
    time: new Date().toISOString()
  };
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(payload);
}
