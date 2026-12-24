export const demo = {
  id:'demo', goal:'为项目新增测试覆盖报告', branch:'swarm/demo/main', posts:[],
  agents:[['coordinator','coordinator','组织分工并跟踪交付'],['worker-1','worker','实现覆盖报告生成器'],['worker-2','worker','补齐边界条件与单元测试'],['verifier','verifier','运行测试并检查集成结果']].map(([id,role,brief])=>({id,role,brief,state:'running',events:[]}))
};
export const sequence = [
 ['coordinator',['worker-1','worker-2'],'分工已确认：实现报告生成器，并行补充测试。','brief','message','已拆分为实现与测试两个任务。'],
 ['worker-1',[],'报告生成器的核心逻辑已完成。','message','tool','write src/report.ts'],
 ['worker-2',['worker-1'],'边界条件测试已加上，请确认空输入的返回格式。','message','tool','write test/report.test.ts'],
 ['worker-1',['worker-2','verifier'],'空输入返回空报告。改动已交接，请验证。','result','output','report.ts written successfully'],
 ['verifier',['coordinator'],'第一轮验证通过，接下来检查 CI 与报告格式。','result','output','✓ 12 passed · 0 failed'],
 ['coordinator',['worker-1','worker-2'],'增加 CI 摘要和覆盖率阈值验证。','brief','message','第二阶段：CI 接入与验收'],
 ['worker-1',['worker-2'],'已接入 CI 摘要，报告可上传为构建产物。','message','tool','更新 CI 覆盖率报告步骤'],
 ['worker-2',['verifier'],'阈值校验用例已补齐，覆盖达标和未达标的分支。','message','tool','增加覆盖率阈值用例'],
 ['verifier',['worker-1'],'阈值失败路径正常；空项目的摘要字段需要补一个默认值。','message','output','检查结果：1 个摘要字段缺失'],
 ['worker-1',['verifier'],'空项目摘要的默认值已补齐，请复测。','result','tool','补齐空项目的摘要默认值'],
 ['worker-2',['worker-1'],'回归用例通过，报告字段与读取方兼容。','result','output','✓ 报告格式兼容性检查通过'],
 ['verifier',['coordinator'],'复测通过，18 项测试均通过，产物可读取。','result','output','✓ 18 passed · 0 failed'],
 ['coordinator',['worker-1','worker-2'],'请整理使用说明和覆盖率阈值配置示例。','brief','message','第三阶段：文档与交付'],
 ['worker-1',['worker-2'],'报告生成命令与产物路径已补到文档。','message','tool','更新 README 的报告生成说明'],
 ['worker-2',['verifier'],'配置示例已补齐，请按文档走一遍流程。','message','tool','添加覆盖率阈值配置示例'],
 ['verifier',['coordinator'],'已按文档复现，生成、上传和阈值检查全部通过。','result','output','✓ 文档流程验证通过'],
 ['coordinator',['worker-1','worker-2','verifier'],'交付完成：覆盖率报告、CI 集成和使用文档都已就绪。','result','message','已汇总交付结果。'],
];
