import { queue } from "./queue.js";
import { runAnalysis } from "../services/analysis.service.js";
import { log } from "../config/logger.js";

export function registerAnalysisWorker() {
  queue().process(async (jobId, data) => {
    log.info(`▶ analyze ${jobId} ${data.owner}/${data.repo}`);
    await runAnalysis(jobId, data);
    log.info(`■ done    ${jobId}`);
  });
}
