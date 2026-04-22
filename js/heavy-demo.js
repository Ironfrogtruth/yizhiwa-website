const roles = [
    {
        id: 'sales',
        name: '渠道销售',
        summary: '重点关注客户提报、缺资料、续约窗口和高层拜访安排。',
        metrics: [
            { label: '我的提报客户', value: 18 },
            { label: '待审核', value: 4 },
            { label: '缺资料', value: 3 },
            { label: '60天续约窗口', value: 6 }
        ],
        todo: ['新建重客提报', '补齐归属材料', '触发高层拜访申请', '拉齐续约战情室']
    },
    {
        id: 'admin',
        name: '重客管理员',
        summary: '关注去重审核、归属判定、分派与超时卡点。',
        metrics: [
            { label: '待审核池', value: 23 },
            { label: '重复提报', value: 5 },
            { label: '待分派', value: 9 },
            { label: '红黄灯客户', value: 12 }
        ],
        todo: ['审核客户快速提报', '确认归属与层级', '分派P1动作工单包', '处理升级事件']
    },
    {
        id: 'executor',
        name: '好医生执行',
        summary: '关注待接单动作、交付物上传、待验收节点。',
        metrics: [
            { label: '今日待接单', value: 15 },
            { label: '本周到期', value: 21 },
            { label: '待上传交付物', value: 8 },
            { label: '待验收', value: 6 }
        ],
        todo: ['执行建档与配置任务', '上传方案/纪要/活动照片', '提交验收并催办', '响应投诉和理赔收单']
    },
    {
        id: 'leader',
        name: '管理层',
        summary: '聚焦覆盖率、区域推进率、风险与续约预警。',
        metrics: [
            { label: 'TOP200覆盖率', value: '86%' },
            { label: '逾期动作', value: 37 },
            { label: '续约预警', value: 11 },
            { label: '高风险客诉', value: 2 }
        ],
        todo: ['查看战情大屏', '推动红灯客户升级', '审批专项资源', '主持30天续约战情会']
    }
];

const objectModel = [
    '客户主档', '客户项目', '阶段包', '动作工单', '协同子任务', '审批单/驳回单', '风险事件单'
];

const customerStates = ['草稿', '待审核', '已驳回', '已立项', 'P1进行中', 'P2进行中', 'P3进行中', '已续约', '已流失', '已关闭'];
const ticketStates = ['草稿', '待提交', '待审核', '待接单', '执行中', '待验收', '已完成', '已超时', '已挂起', '已驳回'];
const riskStates = ['已发现', '待响应', '处理中', '已升级', '待复核', '已关闭'];

const routeSteps = [
    '提报审核通过 → 建档专员补全客户画像（1.3客户建档）',
    '建档完成 → 区域经理组建项目组并锁定主责/配合人（1.4成立项目组）',
    '项目组成立 → 生成P1动作包：接洽、诊断、高层拜访、方案设计',
    '方案通过 → 进入配置与宣导执行：注册、到企活动、资源落地',
    'P2阶段 → 高管服务、活化运营、理赔收单、满意度反馈',
    'P3阶段 → 续约方案、关键人汇报、60/30天战情升级'
];

const kpiData = [
    { label: '重客总数', value: 428 },
    { label: 'TOP200覆盖', value: '172/200' },
    { label: 'P1/P2/P3分布', value: '26% / 49% / 25%' },
    { label: '风险事件', value: 19 },
    { label: '逾期动作', value: 37 },
    { label: '续约预警', value: 11 }
];

const riskRows = [
    ['华北能源集团', 'TOP200', 'P2', '红灯：关键节点超时72h', '李敏', '升级总部重客办+短信提醒'],
    ['云岭通信', '重客', 'P1', '黄灯：附件缺失', '张凯', '24h内补齐交付物并复核'],
    ['嘉华制造', '重客', 'P3', '红灯：60天无续约方案', '王珊', '立即发起续约战情室']
];

const ruleEngine = {
    top200: {
        resources: '高配包：高管权益+到企服务+医务室方案',
        approval: '二级审核（区域+总部）',
        notify: '站内+快乐平安+邮件+红灯可短信'
    },
    key: {
        resources: '标准重客包：到企服务+药箱+运营活动',
        approval: '区域审核',
        notify: '站内+快乐平安+邮件'
    },
    normal: {
        resources: '基础服务包：线上宣导+基础运营',
        approval: '快速审核',
        notify: '站内待办+邮件'
    }
};

function renderRoleTabs() {
    const tabs = document.getElementById('role-tabs');
    tabs.innerHTML = roles.map((role, index) => `
        <button class="role-tab ${index === 0 ? 'active' : ''}" data-role="${role.id}">${role.name}</button>
    `).join('');

    tabs.addEventListener('click', (event) => {
        const target = event.target.closest('.role-tab');
        if (!target) return;
        document.querySelectorAll('.role-tab').forEach(tab => tab.classList.remove('active'));
        target.classList.add('active');
        renderRolePanel(target.dataset.role);
    });
}

function renderRolePanel(roleId = roles[0].id) {
    const role = roles.find(item => item.id === roleId);
    const panel = document.getElementById('role-panels');
    panel.innerHTML = `
      <article class="panel">
        <h3>${role.name}首页</h3>
        <p>${role.summary}</p>
        <div class="metric-grid">
            ${role.metrics.map(metric => `<div class="metric"><span>${metric.label}</span><strong>${metric.value}</strong></div>`).join('')}
        </div>
        <div class="tag-list">
            ${role.todo.map(item => `<span class="tag">${item}</span>`).join('')}
        </div>
      </article>
    `;
}

function renderStaticLists() {
    const fill = (id, items) => {
        document.getElementById(id).innerHTML = items.map(item => `<li>${item}</li>`).join('');
    };

    document.getElementById('object-grid').innerHTML = objectModel.map(item => `
      <article class="object-card">
        <h3>${item}</h3>
        <p>支持字段、责任、时限、附件、验收与催办规则配置。</p>
      </article>
    `).join('');

    fill('customer-state-list', customerStates);
    fill('ticket-state-list', ticketStates);
    fill('risk-state-list', riskStates);
    fill('route-list', routeSteps);

    document.getElementById('kpi-grid').innerHTML = kpiData.map(item => `
      <article class="kpi-card"><span>${item.label}</span><strong>${item.value}</strong></article>
    `).join('');

    document.getElementById('risk-table-body').innerHTML = riskRows.map(row => `
      <tr>
        <td>${row[0]}</td>
        <td>${row[1]}</td>
        <td>${row[2]}</td>
        <td class="${row[3].includes('红灯') ? 'alert-red' : 'alert-yellow'}">${row[3]}</td>
        <td>${row[4]}</td>
        <td>${row[5]}</td>
      </tr>
    `).join('');
}

function evaluateRule(level, phase, overdue) {
    const profile = ruleEngine[level];
    const reportType = phase === 'p1' ? '周报' : phase === 'p2' ? '双周报+对外通报' : '月报+续约专项';
    let light = '绿灯';
    let escalation = '按标准节奏提醒责任人';

    if (overdue >= 48) {
        light = '红灯';
        escalation = '抄送上级并进入升级处理池';
    } else if (overdue > 0) {
        light = '黄灯';
        escalation = '按天催办并要求补齐证据链';
    }

    return [
        `资源包建议：${profile.resources}`,
        `审批链路：${profile.approval}`,
        `通知方式：${profile.notify}`,
        `阶段通报：${reportType}`,
        `风险灯色：${light}`,
        `升级动作：${escalation}`
    ];
}

function bindRuleForm() {
    const form = document.getElementById('rule-form');
    const result = document.getElementById('rule-result');

    const renderResult = (items) => {
        result.innerHTML = items.map(item => `<div class="rule-item">${item}</div>`).join('');
    };

    renderResult(evaluateRule('top200', 'p1', 0));

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const level = document.getElementById('customer-level').value;
        const phase = document.getElementById('phase-level').value;
        const overdue = Number(document.getElementById('overdue-hours').value || 0);
        renderResult(evaluateRule(level, phase, overdue));
    });
}

function bindScrollButtons() {
    document.querySelectorAll('[data-scroll]').forEach(button => {
        button.addEventListener('click', () => {
            const target = document.querySelector(button.dataset.scroll);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    renderRoleTabs();
    renderRolePanel();
    renderStaticLists();
    bindRuleForm();
    bindScrollButtons();
});
