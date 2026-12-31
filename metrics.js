// 作品集指标。将数值和单位一起填在右侧双引号内。空值不显示。
// 这里是公开文件，请只填写可以对外披露的汇总数据。
// 不同项目请分别标注统计周期和归属，避免将曝光或成交重复计算。
(() => {
  const data = {
    // 01 市场洞察与品牌策略
    strategy: {
      "重点市场": "",
      "调研品牌": "",
      "目标客群": ""
    },
    // 02 整合营销策划与项目统筹
    launch: {
      "项目触达人数": "",
      "媒体报道": "",
      "项目视频观看次数": ""
    },
    // 03 品牌叙事与创意策略
    creative: {
      "发布内容": "",
      "平均互动率": "",
      "视频完播率": ""
    },
    // 04 媒介策略与商业增长
    social: {
      "B2B 有效销售线索": "",
      "B2B 成交金额": "",
      "美国 DTC 获客成本": "",
      "美国 DTC 购买转化率": "",
      "美国 DTC 社群规模": "",
      "Facebook 浏览量": "",
      "Instagram 浏览量": "",
      "TikTok 单条播放量": "",
      "YouTube 订阅量": ""
    },
    // 05 全球营销资源与渠道合作
    partnerships: {
      "合作达人": "",
      "达人活动触达人数": "",
      "联盟渠道订单": "",
      "联盟渠道销售额": ""
    },
    // 06 营销自动化与智能化应用。完成实测后再填写。
    "ai-workflow": {
      "单次人工制作工时": "",
      "单次 AI 辅助制作工时": "",
      "平均返工次数": ""
    }
  };

  for (const [id, values] of Object.entries(data)) {
    const list = document.querySelector('#' + id + ' .metrics');
    if (!list) continue;
    for (const [label, value] of Object.entries(values)) {
      if (!value.trim()) continue;
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const amount = document.createElement('dd');
      term.textContent = label;
      amount.textContent = value.trim();
      item.append(term, amount);
      list.append(item);
    }
    list.hidden = !list.childElementCount;
  }
})();
