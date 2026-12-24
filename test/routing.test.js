import test from 'node:test';
import assert from 'node:assert/strict';
import {demo} from '../src/demo.js';
import {getRecipients,routeDemo,terminalMessage} from '../src/routing.js';

test('coordinator is the default, with separate mentions for each other member',()=>{
 const recipients=getRecipients(demo);
 assert.deepEqual(recipients.map(a=>a.id),['coordinator','worker-1','worker-2','verifier']);
 assert.equal(recipients[2].label,'@worker-2');
});

test('direct messages go only to the selected member',()=>{
 const posts=routeDemo(demo,'worker-2','请补测试');
 assert.deepEqual(posts.map(p=>p[1]),[['worker-2']]);
 assert.equal(posts[0][2],'请补测试');
});

test('coordinator receives the message first, then dispatches to a member',()=>{
 const posts=routeDemo(demo,null,'请 @verifier 检查测试');
 assert.deepEqual(posts.map(p=>p[1]),[['coordinator'],['verifier']]);
 assert.equal(posts[1][0],'coordinator');
});

test('terminal forwarding preserves the target and original text',()=>{
 const [panel,worker]=getRecipients(demo);
 assert.match(terminalMessage(panel,'部署前检查'),/协调/);
 assert.equal(terminalMessage(worker,'检查\n覆盖率').split('：\n')[1],'检查\n覆盖率');
 assert.match(terminalMessage(worker,'检查'),/@worker-1/);
});
