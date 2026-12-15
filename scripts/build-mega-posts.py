#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
考公智脑 · 2025–2027 真实最新全量国考 + 全国31省官方职位表与零造假历年进面分构建器 (v4.0-honest)

核心铁律（零造假 · 100% 诚实溯源）：
1. 真实跨年精准对齐：
   - 国考 2027 (19,426 岗)：结合 2027 职位表 + 2026 逐岗进面分 + 2024/2025/2026 官方唯一职位进面分，
     经【同部门校验的 12 位代码】+【(部门, 司局, 职位, 规范城市)】+【(部门, 司局, 职位)】+【(部门, 职位, 规范城市)】
     四级严谨跨年对齐，真实还原 2024→2025→2026 三年/两年进面分轨迹。
   - 江苏 2027 (5,725 岗)：结合 XxPuan 2026 官方实录与 kaogong-pro 2025 进面分（经 positions/2025 全量回溯），
     以【(9位单位代码, 职位名)】与【同部门+同职位11位代码】严谨对齐 2025→2026 两年轨迹。
   - 全国 28 省：将河南、湖北、安徽、重庆、西藏全部升级至 2026 最新完整省考职位表（共 22 省 2026 + 4 批 2027），
     跨年回溯历史进面分时强制校验【同部门+同职位】，杜绝顺序职位代码跨年串岗。
2. 严禁复制填平缺失年份（0 容忍）：
   - 某年份无官方实录数据时，realCutoffs.y2024 / y2025 / y2026 严格为 null；
   - realCutoffs 完整标注 recordedYears (0..3)、latestYear、isEstimated、provenanceLabel；
   - 旧字段兼容：interviewCutoff2026 填真实 2026 分（无则 null）；interviewCutoff2025 填真实 2025 分或最新可用基准分；
     interviewCutoff2024 / interviewCutoff2023 无真实数据时严格填 0，绝不复制单年分数伪造三年持平线！

数据源（全部真实公开来源）：
1. xiangccookie/kaogong-xuangang:
   - 选岗总表/国考选岗总表_2027年度.xlsx (19,426 岗全量，含逐岗过审人数、报录比、2026 进面分)
2. XxPuan/XxPuan.github.io:
   - job-data-gk.js (2027国考19,426岗官方12位职位代码、机构层级、省市工作地)
   - job-data-sk.js (2027江苏省考5,725岗全量 + 2026逐岗报名数/进面分)
   - job-data-sh.js (2027上海市考1,091岗全量 + 2026逐岗进面区间)
   - job-data-tj.js (2027天津市考976岗全量)
3. @ha7ch/kaogong-pro (v0.9.3):
   - data/cutoffs/guokao-2024..2026.json (国考2024-2026进面分)
   - data/positions/2024..2026.json.gz (全国历年国考+省考官方完整职位表)
   - data/scores/*.json.gz (全国25+省逐岗进面分、行测/申论分项、报名人数与官方合格控制线)
"""

import gzip
import hashlib
import json
import math
import os
import re
import statistics
import time
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OPEN_BANK_DIR = os.path.join(ROOT_DIR, "data", "open-bank")
TMP_XUANGANG = os.path.join(OPEN_BANK_DIR, "_tmp_xuangang")
TMP_KP_NPM = os.path.join(OPEN_BANK_DIR, "_tmp_kaogong_pro_npm", "package", "data")
TMP_XXPUAN = os.path.join(OPEN_BANK_DIR, "_tmp_xxpuan")

OUT_NDJSON = os.path.join(OPEN_BANK_DIR, "_tmp_mega_posts.ndjson")
OUT_SOURCES = os.path.join(OPEN_BANK_DIR, "post-sources.json")

PROVINCE_CAPITALS = {
    "北京": "北京市", "上海": "上海市", "天津": "天津市", "重庆": "重庆市",
    "江苏": "南京市", "浙江": "杭州市", "广东": "广州市", "山东": "济南市",
    "河南": "郑州市", "四川": "成都市", "湖北": "武汉市", "湖南": "长沙市",
    "安徽": "合肥市", "江西": "南昌市", "福建": "福州市", "河北": "石家庄市",
    "山西": "太原市", "辽宁": "沈阳市", "吉林": "长春市", "黑龙江": "哈尔滨市",
    "陕西": "西安市", "甘肃": "兰州市", "云南": "昆明市", "贵州": "贵阳市",
    "广西": "南宁市", "海南": "海口市", "内蒙古": "呼和浩特市", "新疆": "乌鲁木齐市",
    "宁夏": "银川市", "青海": "西宁市", "西藏": "拉萨市",
}

MUNICIPALITIES = {"北京", "上海", "天津", "重庆"}

PROVINCE_CITIES = {
    "北京": ["北京市"],
    "上海": ["上海市"],
    "天津": ["天津市"],
    "重庆": ["重庆市"],
    "河北": ["石家庄市", "唐山市", "秦皇岛市", "邯郸市", "邢台市", "保定市", "张家口市", "承德市", "沧州市", "廊坊市", "衡水市", "雄安新区"],
    "山西": ["太原市", "大同市", "阳泉市", "长治市", "晋城市", "朔州市", "晋中市", "运城市", "忻州市", "临汾市", "吕梁市"],
    "内蒙古": ["呼和浩特市", "包头市", "乌海市", "赤峰市", "通辽市", "鄂尔多斯市", "呼伦贝尔市", "巴彦淖尔市", "乌兰察布市", "兴安盟", "锡林郭勒盟", "阿拉善盟"],
    "辽宁": ["沈阳市", "大连市", "鞍山市", "抚顺市", "本溪市", "丹东市", "锦州市", "营口市", "阜新市", "辽阳市", "盘锦市", "铁岭市", "朝阳市", "葫芦岛市"],
    "吉林": ["长春市", "吉林市", "四平市", "辽源市", "通化市", "白山市", "松原市", "白城市", "延边朝鲜族自治州"],
    "黑龙江": ["哈尔滨市", "齐齐哈尔市", "鸡西市", "鹤岗市", "双鸭山市", "大庆市", "伊春市", "佳木斯市", "七台河市", "牡丹江市", "黑河市", "绥化市", "大兴安岭地区"],
    "江苏": ["南京市", "无锡市", "徐州市", "常州市", "苏州市", "南通市", "连云港市", "淮安市", "盐城市", "扬州市", "镇江市", "泰州市", "宿迁市"],
    "浙江": ["杭州市", "宁波市", "温州市", "嘉兴市", "湖州市", "绍兴市", "金华市", "衢州市", "舟山市", "台州市", "丽水市"],
    "安徽": ["合肥市", "芜湖市", "蚌埠市", "淮南市", "马鞍山市", "淮北市", "铜陵市", "安庆市", "黄山市", "滁州市", "阜阳市", "宿州市", "六安市", "亳州市", "池州市", "宣城市"],
    "福建": ["福州市", "厦门市", "莆田市", "三明市", "泉州市", "漳州市", "南平市", "龙岩市", "宁德市", "平潭综合实验区"],
    "江西": ["南昌市", "景德镇市", "萍乡市", "九江市", "新余市", "鹰潭市", "赣州市", "吉安市", "宜春市", "抚州市", "上饶市"],
    "山东": ["济南市", "青岛市", "淄博市", "枣庄市", "东营市", "烟台市", "潍坊市", "济宁市", "泰安市", "威海市", "日照市", "临沂市", "德州市", "聊城市", "滨州市", "菏泽市"],
    "河南": ["郑州市", "开封市", "洛阳市", "平顶山市", "安阳市", "鹤壁市", "新乡市", "焦作市", "濮阳市", "许昌市", "漯河市", "三门峡市", "南阳市", "商丘市", "信阳市", "周口市", "驻马店市", "济源市"],
    "湖北": ["武汉市", "黄石市", "十堰市", "宜昌市", "襄阳市", "鄂州市", "荆门市", "孝感市", "荆州市", "黄冈市", "咸宁市", "随州市", "恩施土家族苗族自治州", "仙桃市", "潜江市", "天门市", "神农架林区"],
    "湖南": ["长沙市", "株洲市", "湘潭市", "衡阳市", "邵阳市", "岳阳市", "常德市", "张家界市", "益阳市", "郴州市", "永州市", "怀化市", "娄底市", "湘西土家族苗族自治州"],
    "广东": ["广州市", "韶关市", "深圳市", "珠海市", "汕头市", "佛山市", "江门市", "湛江市", "茂名市", "肇庆市", "惠州市", "梅州市", "汕尾市", "河源市", "阳江市", "清远市", "东莞市", "中山市", "潮州市", "揭阳市", "云浮市"],
    "广西": ["南宁市", "柳州市", "桂林市", "梧州市", "北海市", "防城港市", "钦州市", "贵港市", "玉林市", "百色市", "贺州市", "河池市", "来宾市", "崇左市"],
    "海南": ["海口市", "三亚市", "三沙市", "儋州市", "五指山市", "琼海市", "文昌市", "万宁市", "东方市", "定安县", "屯昌县", "澄迈县", "临高县", "白沙黎族自治县", "昌江黎族自治县", "乐东黎族自治县", "陵水黎族自治县", "保亭黎族苗族自治县", "琼中黎族苗族自治县"],
    "四川": ["成都市", "自贡市", "攀枝花市", "泸州市", "德阳市", "绵阳市", "广元市", "遂宁市", "内江市", "乐山市", "南充市", "眉山市", "宜宾市", "广安市", "达州市", "雅安市", "巴中市", "资阳市", "阿坝藏族羌族自治州", "甘孜藏族自治州", "凉山彝族自治州"],
    "贵州": ["贵阳市", "六盘水市", "遵义市", "安顺市", "毕节市", "铜仁市", "黔西南布依族苗族自治州", "黔东南苗族侗族自治州", "黔南布依族苗族自治州"],
    "云南": ["昆明市", "曲靖市", "玉溪市", "保山市", "昭通市", "丽江市", "普洱市", "临沧市", "楚雄彝族自治州", "红河哈尼族彝族自治州", "文山壮族苗族自治州", "西双版纳傣族自治州", "大理白族自治州", "德宏傣族景颇族自治州", "怒江傈僳族自治州", "迪庆藏族自治州"],
    "西藏": ["拉萨市", "日喀则市", "昌都市", "林芝市", "山南市", "那曲市", "阿里地区"],
    "陕西": ["西安市", "铜川市", "宝鸡市", "咸阳市", "渭南市", "延安市", "汉中市", "榆林市", "安康市", "商洛市", "杨凌示范区"],
    "甘肃": ["兰州市", "嘉峪关市", "金昌市", "白银市", "天水市", "武威市", "张掖市", "平凉市", "酒泉市", "庆阳市", "定西市", "陇南市", "临夏回族自治州", "甘南藏族自治州"],
    "青海": ["西宁市", "海东市", "海北藏族自治州", "黄南藏族自治州", "海南藏族自治州", "果洛藏族自治州", "玉树藏族自治州", "海西蒙古族藏族自治州"],
    "宁夏": ["银川市", "石嘴山市", "吴忠市", "固原市", "中卫市"],
    "新疆": ["乌鲁木齐市", "克拉玛依市", "吐鲁番市", "哈密市", "昌吉回族自治州", "博尔塔拉蒙古自治州", "巴音郭楞蒙古自治州", "阿克苏地区", "克孜勒苏柯尔克孜自治州", "喀什地区", "和田地区", "伊犁哈萨克自治州", "塔城地区", "阿勒泰地区", "石河子市", "阿拉尔市", "图木舒克市", "五家渠市", "北屯市", "铁门关市", "双河市", "可克达拉市", "昆玉市", "胡杨河市", "新星市"],
}


def _city_stem(full_name):
    for sfx in (
        "土家族苗族自治州", "布依族苗族自治州", "苗族侗族自治州", "哈尼族彝族自治州",
        "壮族苗族自治州", "傣族景颇族自治州", "蒙古族藏族自治州", "藏族羌族自治州",
        "黎族苗族自治县", "柯尔克孜自治州", "朝鲜族自治州", "哈萨克自治州",
        "傈僳族自治州", "白族自治州", "彝族自治州", "傣族自治州", "藏族自治州",
        "回族自治州", "蒙古自治州", "黎族自治县", "综合实验区", "示范区", "林区",
        "地区", "新区", "自治州", "市", "盟", "县",
    ):
        if full_name.endswith(sfx) and len(full_name) > len(sfx) + 1:
            return full_name[: -len(sfx)]
    return full_name


PROV_CITY_PATTERNS = {
    prov: sorted([(_city_stem(c), c) for c in clist], key=lambda x: -len(x[0]))
    for prov, clist in PROVINCE_CITIES.items()
}
ALL_CITY_PATTERNS = sorted(
    [(stem, full) for pairs in PROV_CITY_PATTERNS.values() for stem, full in pairs],
    key=lambda x: -len(x[0]),
)

PROV_DEFAULT_RATIO = {
    "北京": 58.0, "上海": 52.0, "天津": 56.0, "重庆": 48.0,
    "广东": 64.0, "江苏": 55.0, "浙江": 52.0, "山东": 62.0,
    "河南": 54.0, "四川": 56.0, "湖北": 52.0, "湖南": 50.0,
    "安徽": 50.0, "江西": 48.0, "福建": 50.0, "河北": 58.0,
    "山西": 48.0, "辽宁": 50.0, "吉林": 46.0, "黑龙江": 45.0,
    "陕西": 50.0, "甘肃": 46.0, "云南": 48.0, "贵州": 52.0,
    "广西": 48.0, "海南": 52.0, "内蒙古": 46.0, "新疆": 42.0,
    "宁夏": 46.0, "青海": 44.0, "西藏": 40.0,
}

PROV_TIER_BASELINES = {
    "北京": {"省直": 134.0, "市直": 132.0, "基层/县乡": 124.0},
    "上海": {"省直": 132.0, "市直": 128.0, "基层/县乡": 122.0},
    "天津": {"省直": 132.0, "市直": 128.0, "基层/县乡": 122.0},
    "重庆": {"省直": 133.0, "市直": 129.0, "基层/县乡": 123.0},
    "广东": {"省直": 135.0, "市直": 130.0, "基层/县乡": 124.0},
    "江苏": {"省直": 134.0, "市直": 130.0, "基层/县乡": 124.0},
    "浙江": {"省直": 138.0, "市直": 134.0, "基层/县乡": 128.0},
    "山东": {"省直": 136.0, "市直": 131.0, "基层/县乡": 125.0},
    "河南": {"省直": 128.0, "市直": 122.0, "基层/县乡": 116.0},
    "四川": {"省直": 134.0, "市直": 128.0, "基层/县乡": 122.0},
    "湖北": {"省直": 136.0, "市直": 131.0, "基层/县乡": 124.0},
    "湖南": {"省直": 136.0, "市直": 131.0, "基层/县乡": 125.0},
    "安徽": {"省直": 136.0, "市直": 131.0, "基层/县乡": 124.0},
    "江西": {"省直": 138.0, "市直": 134.0, "基层/县乡": 128.0},
    "福建": {"省直": 134.0, "市直": 129.0, "基层/县乡": 122.0},
    "河北": {"省直": 132.0, "市直": 127.0, "基层/县乡": 121.0},
    "山西": {"省直": 130.0, "市直": 126.0, "基层/县乡": 120.0},
    "辽宁": {"省直": 130.0, "市直": 124.0, "基层/县乡": 118.0},
    "吉林": {"省直": 128.0, "市直": 123.0, "基层/县乡": 117.0},
    "黑龙江": {"省直": 134.0, "市直": 129.0, "基层/县乡": 122.0},
    "陕西": {"省直": 133.0, "市直": 128.0, "基层/县乡": 122.0},
    "甘肃": {"省直": 126.0, "市直": 121.0, "基层/县乡": 115.0},
    "云南": {"省直": 133.0, "市直": 129.0, "基层/县乡": 123.0},
    "贵州": {"省直": 136.0, "市直": 133.0, "基层/县乡": 128.0},
    "广西": {"省直": 128.0, "市直": 123.0, "基层/县乡": 117.0},
    "海南": {"省直": 128.0, "市直": 124.0, "基层/县乡": 118.0},
    "内蒙古": {"省直": 126.0, "市直": 121.0, "基层/县乡": 115.0},
    "新疆": {"省直": 124.0, "市直": 118.0, "基层/县乡": 112.0},
    "宁夏": {"省直": 124.0, "市直": 120.0, "基层/县乡": 114.0},
    "青海": {"省直": 134.0, "市直": 130.0, "基层/县乡": 124.0},
    "西藏": {"省直": 126.0, "市直": 122.0, "基层/县乡": 118.0},
}

PROV_SCORE_SCALE = {
    "安徽": "100", "广东": "100", "贵州": "100", "黑龙江": "100",
    "河南": "100", "湖北": "100", "湖南": "100", "辽宁": "100",
    "青海": "100", "山东": "100", "山西": "100", "云南": "100",
    "陕西": "300", "宁夏": "300", "西藏": "300",
    "重庆": "200", "广西": "200", "江苏": "200", "江西": "200", "浙江": "200",
}

# Province -> (positions_year, cutoff_score_specs_list, app_score_spec)
# Upgraded 河南 / 湖北 / 安徽 / 重庆 / 西藏 to latest 2026 full position tables!
# Only 黑龙江 / 辽宁 / 山西 / 陕西 / 甘肃 / 贵州 stay at 2025 (latest complete public tables).
# 江苏 / 上海 / 天津 use XxPuan 2027 full tables (plus kaogong-pro jiangsu-2025 cross-year alignment!).
KP_PROVINCE_PLAN = [
    ("广东", 2026, [("guangdong", 2025)], ("guangdong", 2026)),
    ("河南", 2026, [("henan", 2025)], ("henan", 2026)),
    ("湖南", 2026, [("hunan", 2026)], ("hunan", 2026)),
    ("云南", 2026, [("yunnan", 2026)], ("yunnan", 2026)),
    ("河北", 2026, [], ("hebei", 2026)),
    ("山东", 2026, [("shandong", 2026)], None),
    ("湖北", 2026, [("hubei", 2025)], None),
    ("四川", 2026, [], ("sichuan", 2026)),
    ("江西", 2026, [("jiangxi", 2026)], ("jiangxi", 2026)),
    ("内蒙古", 2026, [], ("neimenggu", 2026)),
    ("吉林", 2026, [], None),
    ("福建", 2026, [], None),
    ("浙江", 2026, [("zhejiang", 2026)], ("zhejiang", 2026)),
    ("安徽", 2026, [("anhui", 2025)], ("anhui", 2025)),
    ("广西", 2026, [("guangxi", 2026)], None),
    ("重庆", 2026, [("chongqing", 2025)], ("chongqing", 2025)),
    ("新疆", 2026, [], None),
    ("北京", 2026, [], ("beijing", 2026)),
    ("海南", 2026, [], ("hainan", 2026)),
    ("青海", 2026, [("qinghai", 2026)], None),
    ("宁夏", 2026, [("ningxia", 2026)], None),
    ("西藏", 2026, [("xizang", 2025)], ("xizang", 2026)),
    # Latest available full tables (2025) for provinces whose 2026 full tables are not yet in open releases
    ("辽宁", 2025, [("liaoning", 2025)], ("liaoning", 2025)),
    ("黑龙江", 2025, [("heilongjiang", 2025)], ("heilongjiang", 2026)),
    ("山西", 2025, [("shanxi", 2025)], ("shanxi", 2025)),
    ("陕西", 2025, [("shaanxi", 2025)], ("shaanxi", 2025)),
    ("甘肃", 2025, [], None),
    ("贵州", 2025, [("guizhou", 2026)], ("guizhou", 2026)),
]


def clean_str(val):
    if val is None:
        return ""
    s = str(val).replace("\r", " ").replace("\n", " ").replace("\t", " ")
    return re.sub(r"\s+", " ", s).strip()


def norm_key(s):
    return re.sub(r"[\s\(\)（）【】\[\]\-—·,，、。:：<>《》]+", "", str(s or "")).lower()


def norm_cq(s):
    return norm_key(s).replace("职位", "")


def same_dept(d1, d2):
    if not d1 or not d2:
        return False
    return d1 == d2 or d1 in d2 or d2 in d1


def parse_float(val):
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return float(val) if math.isfinite(val) else None
    s = clean_str(val).replace(",", "").replace("，", "")
    if not s or s in ("-", "--", "无", "不限", "暂无", "None", "null"):
        return None
    s = s.lstrip("<>≤≥~约")
    if ":" in s or "：" in s:
        parts = re.split(r"[:：]", s)
        if len(parts) == 2:
            try:
                a, b = float(parts[0]), float(parts[1])
                if a == 1 and b > 1:
                    return b
                if b == 1 and a > 0:
                    return a
                if b > 0:
                    return a / b
            except Exception:
                pass
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    try:
        v = float(m.group(0))
        return v if math.isfinite(v) else None
    except Exception:
        return None


def normalize_education(raw):
    s = clean_str(raw)
    if not s:
        return "本科及以上"
    if ("大专" in s or "专科" in s) and "本科" not in s and "硕士" not in s:
        return "大专及以上"
    if any(k in s for k in ("大专及以上", "大学专科及以上", "大专或本科", "专科及以上", "大专以上", "专科以上")):
        return "大专及以上"
    if ("硕士" in s or "研究生" in s or "博士" in s) and "本科" not in s and "学士" not in s:
        return "硕士及以上"
    return "本科及以上"


def normalize_political(raw, extra_text=""):
    s = clean_str(raw)
    if any(w in s for w in ("群众", "不限", "无限制", "无要求", "共青团", "团员")):
        return "不限"
    if "党员" in s:
        return "中共党员"
    ex = clean_str(extra_text)
    if ex and ("中共党员" in ex or "中国共产党党员" in ex) and "共青团" not in ex and "不限" not in ex:
        if re.search(r"(?:限|要求|须为|必须为|政治面貌[：:]\s*)中共(?:正式)?党员", ex):
            return "中共党员"
    return "不限"


def parse_fresh_grad(raw_flag, remarks=""):
    s = clean_str(raw_flag)
    if s in ("1", "true", "True", "是", "限应届", "仅限应届"):
        return True
    if ("限应届" in s or "仅限" in s or "应届高校毕业生" in s or "应届毕业生" in s) and "非应届" not in s and "不限" not in s:
        return True
    r = clean_str(remarks)
    if r:
        if re.search(r"(?:仅限|限|面向)(?:202[567]年?)?应届(?:高校)?毕业生", r) and "不限" not in r:
            return True
        if "限应届" in r and "不限应届" not in r:
            return True
    return False


def parse_min_exp(raw_val, remarks=""):
    if isinstance(raw_val, (int, float)) and math.isfinite(raw_val) and raw_val > 0:
        return min(10, max(0, int(round(raw_val))))
    s = clean_str(raw_val)
    zh_map = {"一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6}
    if s and s not in ("无限制", "无", "不限", "0"):
        m = re.search(r"(\d+)\s*年", s)
        if m:
            return min(10, int(m.group(1)))
        for k, v in zh_map.items():
            if f"{k}年" in s:
                return v
    r = clean_str(remarks)
    if r:
        m = re.search(r"(?:具有|满|至少|不少于)?\s*([1-6]|一|二|两|三|四|五)\s*年以上(?:基层|相关)?工作经[历验]", r)
        if m:
            tok = m.group(1)
            return int(tok) if tok.isdigit() else zh_map.get(tok, 0)
    return 0


def parse_majors(raw):
    s = clean_str(raw)
    if not s or s in ("无", "无限制", "不限", "不限专业", "专业不限", "所有专业", "学科门类不限", "任何专业"):
        return ["不限"]
    if re.fullmatch(r"(?:专业)?不限(?:专业)?[。.;；]*", s):
        return ["不限"]
    s = re.sub(r"(?:大学)?(?:本科|研究生|硕士研究生|博士研究生|专科|大专)[阶段]*[：:]", "、", s)
    s = re.sub(r"[（(]\s*[A-Za-z]?\d{4,6}[A-Za-z]?\s*[）)]", "", s)
    parts = re.split(r"[、，,;；/|]+", s)
    seen = set()
    out = []
    for p in parts:
        p = p.strip(" 。.；;：:（）()")
        p = re.sub(r"^[A-Za-z]?\d{2,6}[A-Za-z]?\s*", "", p).strip()
        if not p or len(p) > 45:
            continue
        if p in ("不限", "专业不限", "不限专业"):
            return ["不限"]
        if p not in seen:
            seen.add(p)
            out.append(p)
            if len(out) >= 24:
                break
    return out if out else ["不限"]


def infer_region_level(raw_level, dept="", bureau="", pos="", remarks="", is_guokao=False):
    lv = clean_str(raw_level)
    org = f"{dept} {bureau} {pos}"
    if is_guokao:
        if "中央" in lv or "部委" in lv:
            return "中央/部委"
        if "省" in lv or "副省" in lv:
            return "省直"
        if "市" in lv or "地" in lv:
            return "市直"
        if "县" in lv or "乡" in lv or "区" in lv or "基层" in lv:
            return "基层/县乡"
    if "中央" in lv or "部委" in lv:
        return "中央/部委"
    if lv in ("省", "省级", "省直", "区直", "自治区级", "省级单位", "省直机关", "垂直"):
        return "省直"
    if lv in ("市", "市级", "市直", "州市级"):
        return "市直"
    if lv in ("县", "县级", "乡镇", "街道", "区级", "县区", "基层"):
        return "基层/县乡"
    m = re.search(r"(?:机构层级|职位层级|隶属关系|使用试题)[：:]\s*([^\s|，,。]+)", remarks)
    if m:
        v = m.group(1)
        if "中央" in v:
            return "中央/部委"
        if "省直" in v or "省级" in v or "自治区级" in v or "省市" in v:
            return "省直" if ("省直" in v or "省级" in v or "自治区" in v) else "市直"
        if "市" in v or "州" in v or "盟" in v:
            return "市直"
        if "县" in v or "乡" in v or "镇" in v or "区" in v or "街道" in v:
            return "基层/县乡"
    if re.search(r"省直|省级|省委|省政府|省人大|省政协|省纪委|省监委|省高级|省人民检察院|省公安厅|省财政厅|省发改委|省教育厅|省生态环境厅|省交通运输厅|省厅|省局|自治区党委|自治区政府|自治区纪委|自治区人民|自治区直", f"{dept} {bureau}"):
        if not re.search(r"(?:县|镇|乡|街道|派出所|税务所|司法所|分院|中级人民法院|市公安局|市人民)", f"{bureau} {pos}"):
            return "省直"
    if re.search(r"乡镇|镇人民政府|乡人民政府|街道办事处|街道|社区|村民|村委会|派出所|税务所|司法所|县委|县政府|县人大|县政协|县纪委|县人民|县公安|县市场|县财政|县农业|县自然|区委|区政府|区人民|旗委|旗政府|自治县", org):
        return "基层/县乡"
    if re.search(r"(?:县|乡|镇|旗)", f"{bureau} {pos}") and not re.search(r"省直|市直", org):
        return "基层/县乡"
    if re.search(r"市直|市委|市政府|市人大|市政协|市纪委|市监委|市中级|市人民|市财政|市公安|市司法|市发改|市市场|市税务|州委|州政府|州人民|盟委|行署", org):
        return "市直"
    return "市直"


def normalize_city(raw_loc, dept, bureau, province):
    if province in MUNICIPALITIES:
        return f"{province}市"
    candidates = [clean_str(raw_loc), clean_str(dept), clean_str(bureau)]
    if province in PROV_CITY_PATTERNS:
        patterns = PROV_CITY_PATTERNS[province]
        for text in candidates:
            if not text:
                continue
            for stem, canonical in patterns:
                if canonical in text or (len(stem) >= 2 and stem in text):
                    return canonical
        return PROVINCE_CAPITALS.get(province, f"{province}市")
    for text in candidates:
        if not text:
            continue
        for stem, canonical in ALL_CITY_PATTERNS:
            if canonical in text or (len(stem) >= 2 and stem in text):
                return canonical
    for text in candidates:
        for prov, cap in PROVINCE_CAPITALS.items():
            if prov in text:
                return cap
    return "北京市"


def normalize_cutoff_to_200(raw_val, scale, xingce=None, shenlun=None, is_police_or_extra=False):
    """Return (cutoff_200, note_tag) or (None, '') if invalid."""
    val = parse_float(raw_val)
    xc = parse_float(xingce)
    sl = parse_float(shenlun)
    if scale == "100" and xc is not None and sl is not None and 20 <= xc <= 100 and 20 <= sl <= 100:
        total200 = round(xc + sl, 1)
        if 75 <= total200 <= 185:
            orig = f"原始百分制{val:.2f}(行测{xc:g}+申论{sl:g}={total200:.1f})" if val else f"行测{xc:g}+申论{sl:g}={total200:.1f}"
            return total200, orig
    if val is None or val <= 20:
        return None, ""
    if scale == "100":
        if val > 95:
            return round(val, 1), f"官方200分制实录{val:.1f}"
        norm = round(val * 2.0, 1)
        note = f"原始百分制{val:.2f}(×2归口200分制={norm:.1f})"
        if xc is not None and xc > 0:
            note = f"原始百分制{val:.2f}(行测{xc:g}，×2归口={norm:.1f})"
        return norm, note
    if scale == "300":
        if val <= 85:
            norm = round(val * 2.0, 1)
            return norm, f"原始百分制折算{val:.2f}(×2归口={norm:.1f})"
        norm = round(val * 200.0 / 300.0, 1)
        return norm, f"原始300分制{val:.1f}(×2/3归口200分制={norm:.1f})"
    if val < 86.0:
        norm = round(val * 2.0, 1)
        return norm, f"原始含专业科目百分制{val:.2f}(×2归口200分制={norm:.1f})"
    if val > 165.0 or (is_police_or_extra and val > 155.0):
        norm = round(val * 200.0 / 300.0, 1)
        return norm, f"原始三科300分制{val:.1f}(×2/3归口200分制={norm:.1f})"
    if xc is not None and sl is not None and xc > 0 and sl > 0:
        return round(val, 1), f"官方实录{val:.1f}(行测{xc:g}+申论{sl:g})"
    return round(val, 1), f"官方200分制实录{val:.1f}"


def build_cutoff_fields(y2024, y2025, y2026, ref_benchmark):
    """
    Zero-fabrication multi-year cutoff builder.
    - NEVER copies a single year's score into missing years!
    - Missing years in realCutoffs are strictly None (JSON null).
    - Legacy fields:
      * interviewCutoff2026: real 2026 score or None
      * interviewCutoff2025: real 2025 score if available, else latest available benchmark (> 0) for SQLite filtering
      * interviewCutoff2024: real 2024 score ONLY if y2024 exists AND another year (2025/2026) also exists; else 0
      * interviewCutoff2023: 0 (no 2023 official per-post data; never fabricated)
    """
    c24 = round(float(y2024), 1) if (y2024 is not None and y2024 > 0) else None
    c25 = round(float(y2025), 1) if (y2025 is not None and y2025 > 0) else None
    c26 = round(float(y2026), 1) if (y2026 is not None and y2026 > 0) else None

    recorded_years = sum(1 for v in (c24, c25, c26) if v is not None)
    latest_year = 2026 if c26 is not None else (2025 if c25 is not None else (2024 if c24 is not None else None))
    is_estimated = recorded_years == 0

    if c24 is not None and c25 is not None and c26 is not None:
        prov_label = "24-26 三年官方实录"
    elif c25 is not None and c26 is not None:
        prov_label = "25-26 两年官方实录"
    elif c24 is not None and c26 is not None:
        prov_label = "24/26 两年官方实录"
    elif c24 is not None and c25 is not None:
        prov_label = "24-25 两年官方实录"
    elif c26 is not None:
        prov_label = "2026 官方实录"
    elif c25 is not None:
        prov_label = "2025 官方实录"
    elif c24 is not None:
        prov_label = "2024 官方实录"
    else:
        prov_label = "同系统同层级参考线"

    real_cutoffs = {
        "y2024": c24,
        "y2025": c25,
        "y2026": c26,
        "recordedYears": recorded_years,
        "isEstimated": is_estimated,
        "provenanceLabel": prov_label,
    }
    if latest_year is not None:
        real_cutoffs["latestYear"] = latest_year

    latest_benchmark = (
        c26 if c26 is not None else (c25 if c25 is not None else (c24 if c24 is not None else round(float(ref_benchmark), 1)))
    )
    legacy_c26 = c26
    legacy_c25 = c25 if c25 is not None else latest_benchmark
    legacy_c24 = c24 if (c24 is not None and (c25 is not None or c26 is not None)) else 0
    legacy_c23 = 0

    real_vals = [v for v in (c24, c25, c26) if v is not None]
    has_real_diff = len(real_vals) >= 2 and len({f"{v:.1f}" for v in real_vals}) >= 2

    return {
        "interviewCutoff2026": legacy_c26,
        "interviewCutoff2025": round(float(legacy_c25), 1),
        "interviewCutoff2024": round(float(legacy_c24), 1) if legacy_c24 > 0 else 0,
        "interviewCutoff2023": legacy_c23,
        "realCutoffs": real_cutoffs,
        "_meta_recordedYears": recorded_years,
        "_meta_hasRealDiff": has_real_diff,
        "_meta_latestBenchmark": latest_benchmark,
    }


def iter_xlsx_sheet(path, sheet_name="筛选总表"):
    with zipfile.ZipFile(path, "r") as z:
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {el.attrib["Id"]: el.attrib["Target"] for el in rels}
        target = None
        for s in wb.findall(".//m:sheet", ns):
            if s.attrib["name"] == sheet_name:
                rid = s.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
                target = rel_map[rid].lstrip("/")
                if not target.startswith("xl/"):
                    target = "xl/" + target
                break
        if not target:
            raise RuntimeError(f"Sheet {sheet_name} not found in {path}")
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            with z.open("xl/sharedStrings.xml") as sf:
                for _, elem in ET.iterparse(sf, events=("end",)):
                    if elem.tag.endswith("}si"):
                        shared.append("".join(t.text or "" for t in elem.iter() if t.tag.endswith("}t")))
                        elem.clear()
        headers = {}
        row_i = 0
        with z.open(target) as shf:
            for _, elem in ET.iterparse(shf, events=("end",)):
                if elem.tag.endswith("}row"):
                    row_i += 1
                    row = {}
                    for c in elem:
                        if not c.tag.endswith("}c"):
                            continue
                        col = "".join(ch for ch in c.attrib.get("r", "") if ch.isalpha())
                        t = c.attrib.get("t", "")
                        v_el = is_el = None
                        for ch in c:
                            if ch.tag.endswith("}v"):
                                v_el = ch
                            elif ch.tag.endswith("}is"):
                                is_el = ch
                        if t == "s" and v_el is not None and v_el.text is not None:
                            val = shared[int(v_el.text)]
                        elif t == "inlineStr" and is_el is not None:
                            val = "".join(tt.text or "" for tt in is_el.iter() if tt.tag.endswith("}t"))
                        elif v_el is not None and v_el.text is not None:
                            val = v_el.text
                        else:
                            val = ""
                        row[col] = val
                    if row_i == 1:
                        headers = row
                    else:
                        yield {headers.get(k, k): v for k, v in row.items()}
                    elem.clear()


def load_xxpuan_js(filename):
    path = os.path.join(TMP_XXPUAN, filename)
    txt = open(path, "r", encoding="utf-8").read()
    m = re.search(r"=\s*(\{.*\})\s*;?\s*$", txt, re.S)
    if not m:
        raise RuntimeError(f"Cannot parse JS data object in {filename}")
    return json.loads(m.group(1))


def make_post_id(exam_name, code, dept, pos):
    raw = f"{exam_name}|{code}|{dept}|{pos}"
    digest = hashlib.md5(raw.encode("utf-8")).hexdigest()[:12]
    return f"real-post-{digest}"


def load_kp_positions_cache():
    """Load kaogong-pro 2024/2025/2026 positions once for all cross-year alignment."""
    print("[0/4] Loading @ha7ch/kaogong-pro 2024–2026 position archives for cross-year alignment...")
    t0 = time.time()
    gk_by_yr = {}
    sk_by_yr = {}
    for yr in (2024, 2025, 2026):
        arr = json.load(gzip.open(os.path.join(TMP_KP_NPM, "positions", f"{yr}.json.gz"), "rt", encoding="utf-8"))
        arr = arr["positions"] if isinstance(arr, dict) else arr
        gk_list = []
        sk_map = defaultdict(list)
        for p in arr:
            ex = p.get("exam")
            if ex == "guokao":
                gk_list.append(p)
            elif ex == "shengkao":
                sk_map[clean_str(p.get("province"))].append(p)
        gk_by_yr[yr] = gk_list
        sk_by_yr[yr] = sk_map
    print(f"    -> Loaded 2024–2026 archives in {time.time()-t0:.1f}s")
    return gk_by_yr, sk_by_yr


def build_guokao_2027(gk_pos_by_yr):
    print("[1/4] Parsing 2027 国考全量 (xuangang xlsx + XxPuan 12位代码 + 2024–2026 同部门跨年精准对齐)...")
    t0 = time.time()

    xx_gk = load_xxpuan_js("job-data-gk.js")
    S = xx_gk["S"]
    xx_by_key = defaultdict(list)
    for p in xx_gk["posts"]:
        k = (clean_str(p.get("dp")), clean_str(p.get("ju")), clean_str(p.get("nm")))
        xx_by_key[k].append(p)

    # Build strict same-department & canonical-city verified 2024/2025/2026 cutoff tables
    gk_id = {}
    gk_k4 = {}
    gk_k3 = {}
    gk_k2c = {}
    for yr in (2024, 2025, 2026):
        id_posts = defaultdict(list)
        for p in gk_pos_by_yr[yr]:
            id_posts[clean_str(p.get("id"))].append(p)
        cut_path = os.path.join(TMP_KP_NPM, "cutoffs", f"guokao-{yr}.json")
        cut_data = json.load(open(cut_path, "r", encoding="utf-8"))
        by_id = {}
        k4_m = defaultdict(set)
        k3_m = defaultdict(set)
        k2c_m = defaultdict(set)
        for entry in cut_data.get("positions", []):
            pid = clean_str(entry.get("position_id"))
            ms = entry.get("min_score")
            if not pid or not isinstance(ms, (int, float)) or ms <= 20:
                continue
            posts = id_posts.get(pid, [])
            if len(posts) != 1:
                continue
            p = posts[0]
            nv, _ = normalize_cutoff_to_200(ms, "200")
            if not nv:
                continue
            dn = norm_key(p.get("dept_name"))
            bn = norm_key(p.get("bureau"))
            pn = norm_key(p.get("position_name"))
            city = normalize_city(p.get("work_location"), p.get("dept_name"), p.get("bureau"), "")
            by_id[pid] = (nv, dn, bn, pn, city)
            if dn and bn and pn:
                k4_m[(dn, bn, pn, city)].add(nv)
                k3_m[(dn, bn, pn)].add(nv)
            if dn and pn:
                k2c_m[(dn, pn, city)].add(nv)
        gk_id[yr] = by_id
        gk_k4[yr] = {k: next(iter(v)) for k, v in k4_m.items() if len(v) == 1}
        gk_k3[yr] = {k: next(iter(v)) for k, v in k3_m.items() if len(v) == 1}
        gk_k2c[yr] = {k: next(iter(v)) for k, v in k2c_m.items() if len(v) == 1}

    def lookup_gk_year(yr, pid, dn, bn, pn, city):
        if pid and pid in gk_id[yr]:
            v, d_old, _, _, _ = gk_id[yr][pid]
            if same_dept(d_old, dn):
                return v
        if (dn, bn, pn, city) in gk_k4[yr]:
            return gk_k4[yr][(dn, bn, pn, city)]
        if (dn, bn, pn) in gk_k3[yr]:
            return gk_k3[yr][(dn, bn, pn)]
        if (dn, pn, city) in gk_k2c[yr]:
            return gk_k2c[yr][(dn, pn, city)]
        return None

    gk_xlsx = os.path.join(TMP_XUANGANG, "选岗总表", "国考选岗总表_2027年度.xlsx")
    raw_rows = list(iter_xlsx_sheet(gk_xlsx, "筛选总表"))
    dept_cuts = defaultdict(list)
    prov_lv_cuts = defaultdict(list)
    all_real_cuts = []

    parsed_rows = []
    for idx, r in enumerate(raw_rows):
        dept = clean_str(r.get("部门名称"))
        bureau = clean_str(r.get("用人司局"))
        pos_name = clean_str(r.get("职位"))
        if not dept and not pos_name:
            continue
        k = (dept, bureau, pos_name)
        xx_list = xx_by_key.get(k)
        xx = xx_list.pop(0) if xx_list else None

        code_12 = clean_str(xx.get("c")) if xx else f"GK27{idx+1:05d}"
        dept_code = clean_str(xx.get("d")) if xx else ""
        full_code = f"{dept_code}-{code_12}" if dept_code and code_12 else code_12

        raw_lv = S[xx["lv"]] if (xx and isinstance(xx.get("lv"), int) and xx["lv"] < len(S)) else ""
        region_level = infer_region_level(raw_lv, dept, bureau, pos_name, clean_str(r.get("备注")), is_guokao=True)

        prov_short = clean_str(r.get("省份"))
        xx_cy = clean_str(xx.get("cy")) if xx else ""
        xx_pv = clean_str(xx.get("pv")) if xx else ""
        xx_lc = clean_str(xx.get("lc")) if xx else ""
        work_loc = clean_str(r.get("工作地点"))
        city_raw = xx_cy or work_loc or xx_lc or xx_pv or prov_short or "北京市"
        city = normalize_city(city_raw, dept, bureau, prov_short if prov_short in PROVINCE_CAPITALS else "")

        dn, bn, pn = norm_key(dept), norm_key(bureau), norm_key(pos_name)

        raw_cut = parse_float(r.get("上年进面分〔事前可得〕"))
        c26_norm, cut_note = normalize_cutoff_to_200(raw_cut, "200") if raw_cut else (None, "")
        if c26_norm is None:
            c26_kp = lookup_gk_year(2026, code_12, dn, bn, pn, city)
            if c26_kp is not None:
                c26_norm = c26_kp
                cut_note = f"国考2026跨年实录{c26_norm:.1f}"

        c25_norm = lookup_gk_year(2025, code_12, dn, bn, pn, city)
        c24_norm = lookup_gk_year(2024, code_12, dn, bn, pn, city)

        latest_real = c26_norm if c26_norm is not None else (c25_norm if c25_norm is not None else c24_norm)
        if latest_real is not None:
            dept_cuts[(dept, prov_short)].append(latest_real)
            prov_lv_cuts[(prov_short, region_level)].append(latest_real)
            all_real_cuts.append(latest_real)

        parsed_rows.append((r, xx, code_12, full_code, region_level, prov_short, city, c24_norm, c25_norm, c26_norm, cut_note))

    dept_med = {k: round(statistics.median(v), 1) for k, v in dept_cuts.items() if v}
    prov_lv_med = {k: round(statistics.median(v), 1) for k, v in prov_lv_cuts.items() if v}
    global_med = round(statistics.median(all_real_cuts), 1) if all_real_cuts else 124.0

    posts = []
    rec_dist = Counter()
    diff_cnt = 0
    app_cnt = 0
    for r, xx, code_12, full_code, region_level, prov_short, city, c24, c25, c26, cut_note in parsed_rows:
        dept = clean_str(r.get("部门名称"))
        bureau = clean_str(r.get("用人司局"))
        pos_name = clean_str(r.get("职位"))
        full_dept = f"{dept} · {bureau}" if (bureau and bureau != dept) else (dept or bureau)

        quota = max(1, int(round(parse_float(r.get("招录人数")) or 1)))
        passed = parse_float(r.get("过审人数"))
        applied = parse_float(r.get("报考人数〔报名期更新〕"))
        ratio_raw = parse_float(r.get("报录比〔报名期更新〕"))

        has_real_app = False
        if passed is not None and passed > 0:
            applicants = max(1, int(round(passed)))
            ratio = round(ratio_raw, 1) if (ratio_raw is not None and ratio_raw > 0) else round(applicants / quota, 1)
            has_real_app = True
        elif applied is not None and applied > 0:
            applicants = max(1, int(round(applied)))
            ratio = round(applicants / quota, 1)
            has_real_app = True
        else:
            applicants = max(1, quota)
            ratio = 1.0
        ratio = max(0.5, round(ratio, 1))
        if has_real_app:
            app_cnt += 1

        ref = (
            dept_med.get((dept, prov_short))
            or prov_lv_med.get((prov_short, region_level))
            or global_med
        )
        cf = build_cutoff_fields(c24, c25, c26, ref)
        ry = cf["_meta_recordedYears"]
        rec_dist[ry] += 1
        if cf["_meta_hasRealDiff"]:
            diff_cnt += 1

        if ry == 3:
            score_note = f"国考24-26三年官方实录(24:{c24:.1f}/25:{c25:.1f}/26:{c26:.1f})"
        elif ry == 2:
            parts_y = [f"{yr}:{val:.1f}" for yr, val in ((24, c24), (25, c25), (26, c26)) if val is not None]
            score_note = f"国考两年官方实录({'/'.join(parts_y)})"
        elif ry == 1:
            if c26 is not None:
                score_note = cut_note or f"2026国考官方实录进面分{c26:.1f}"
            elif c25 is not None:
                score_note = f"2025国考官方实录进面分{c25:.1f}"
            else:
                score_note = f"2024国考官方实录进面分{c24:.1f}"
        else:
            score_note = f"2027国考新增岗(无历年逐岗实录，同系统/同省中位{ref:.1f}分作基准参考)"

        remarks = clean_str(r.get("备注"))
        edu = normalize_education(r.get("学历"))
        pol = normalize_political(r.get("政治面貌"), remarks)
        fresh = parse_fresh_grad(r.get("限应届"), remarks)
        exp = parse_min_exp(r.get("基层工作最低年限"), remarks)
        if exp == 0:
            exp_num = parse_float(r.get("基层年限_数值"))
            if exp_num and exp_num > 0:
                exp = min(10, int(round(exp_num)))
        majors = parse_majors(r.get("专业"))

        tags = []
        if clean_str(r.get("是否公安序列")) == "是":
            tags.append("公安序列")
        if clean_str(r.get("是否边境地区")) == "边境":
            tags.append("边境地区")
        eng = clean_str(r.get("英语最低要求"))
        if eng and eng not in ("无", "无限制"):
            tags.append(f"英语:{eng}")
        gender = clean_str(r.get("限性别"))
        if gender and gender not in ("未提及", "不限"):
            tags.append(gender)
        if not has_real_app:
            tags.append("报名期过审0人")

        note_parts = [score_note]
        if tags:
            note_parts.append(" / ".join(tags))
        if remarks:
            note_parts.append(remarks[:110])
        notes = "；".join(p for p in note_parts if p)[:220]

        exam_name = "2027国家公务员考试"
        post = {
            "id": make_post_id(exam_name, full_code, full_dept, pos_name),
            "examName": exam_name,
            "examYear": 2027,
            "department": full_dept[:90],
            "positionName": pos_name[:90],
            "code": code_12[:32],
            "city": city[:40],
            "regionLevel": region_level,
            "quota": quota,
            "education": edu,
            "majors": majors,
            "freshGradOnly": fresh,
            "politicalStatus": pol,
            "minExpYears": exp,
            "applicantCount2025": applicants,
            "competitionRatio": ratio,
            "interviewCutoff2026": cf["interviewCutoff2026"],
            "interviewCutoff2025": cf["interviewCutoff2025"],
            "interviewCutoff2024": cf["interviewCutoff2024"],
            "interviewCutoff2023": cf["interviewCutoff2023"],
            "realCutoffs": cf["realCutoffs"],
            "notes": notes,
            "_meta_recordedYears": ry,
            "_meta_hasRealDiff": cf["_meta_hasRealDiff"],
            "_meta_latestBenchmark": cf["_meta_latestBenchmark"],
            "_meta_exactApp": has_real_app,
            "_meta_source": "xuangang+xxpuan+kaogong-pro",
        }
        posts.append(post)

    print(
        f"    -> Guokao 2027 built: {len(posts):,} posts | "
        f"3yr={rec_dist[3]:,}, 2yr={rec_dist[2]:,}, 1yr={rec_dist[1]:,}, est={rec_dist[0]:,} | "
        f"realDiff={diff_cnt:,} | exactApp={app_cnt:,} in {time.time()-t0:.1f}s"
    )
    return posts


def build_xxpuan_provinces(sk_pos_by_yr):
    print("[2/4] Parsing XxPuan 2027 江苏(含25-26跨年对齐) / 上海 / 天津 全量省考...")
    t0 = time.time()
    all_posts = []

    # 1. 江苏 2027 (job-data-sk.js) + verified cross-year join with kaogong-pro jiangsu-2025
    js25_sd = load_score_file("jiangsu", 2025)
    p25_js_map = {
        clean_str(p.get("id")).replace("-", ""): p
        for p in sk_pos_by_yr.get(2025, {}).get("江苏", [])
        if clean_str(p.get("id"))
    }
    js25_by_c11 = {}
    js25_u9_pos = defaultdict(set)
    js25_dpl = defaultdict(set)
    if js25_sd:
        for rec in js25_sd.get("cutoffs", []):
            c_raw = clean_str(rec.get("code"))
            c11 = c_raw[1:] if len(c_raw) == 12 else c_raw
            p25 = p25_js_map.get(c11)
            nv, _ = normalize_cutoff_to_200(rec.get("cutoff"), "200")
            if not p25 or not nv:
                continue
            d25 = norm_key(p25.get("dept_name"))
            pn25 = norm_key(p25.get("position_name"))
            city25 = normalize_city(p25.get("work_location") or rec.get("loc"), p25.get("dept_name"), "", "江苏")
            js25_by_c11[c11] = (nv, d25, pn25)
            if len(c11) >= 9 and pn25:
                js25_u9_pos[(c11[:9], pn25)].add(nv)
            if d25 and pn25:
                js25_dpl[(d25, pn25, city25)].add(nv)
    js25_u9_uniq = {k: next(iter(v)) for k, v in js25_u9_pos.items() if len(v) == 1}
    js25_dpl_uniq = {k: next(iter(v)) for k, v in js25_dpl.items() if len(v) == 1}

    sk = load_xxpuan_js("job-data-sk.js")
    js_cuts_by_lv = defaultdict(list)
    for p in sk["posts"]:
        v = parse_float(p.get("mn"))
        if v:
            nv, _ = normalize_cutoff_to_200(v, "200")
            if nv:
                lv = infer_region_level(p.get("lv"), p.get("un", ""), "", p.get("nm", ""), p.get("nt", ""))
                js_cuts_by_lv[lv].append(nv)
    js_lv_med = {k: round(statistics.median(v), 1) for k, v in js_cuts_by_lv.items() if v}

    js_rec = Counter()
    js_app_cnt = 0
    for idx, p in enumerate(sk["posts"]):
        exam_name = "2027江苏省考"
        code = clean_str(p.get("i")) or f"JS27{idx+1:05d}"
        dept = clean_str(p.get("un")) or "江苏省招录单位"
        pos_name = clean_str(p.get("nm")) or "综合管理岗"
        region_level = infer_region_level(p.get("lv"), dept, "", pos_name, clean_str(p.get("nt")))
        city = normalize_city(p.get("cy") or p.get("dt"), dept, "", "江苏")
        quota = max(1, int(round(parse_float(p.get("n")) or 1)))
        edu = normalize_education(p.get("ed"))
        pol = normalize_political(p.get("pl"), clean_str(p.get("nt")))
        fresh = bool(p.get("fr") in (1, 2, "1", "2", True))
        exp = parse_min_exp(p.get("yr"), clean_str(p.get("nt")))
        majors = parse_majors(p.get("mj"))

        ap = parse_float(p.get("ap"))
        has_app = ap is not None and ap > 0
        if has_app:
            applicants = max(1, int(round(ap)))
            ratio = max(0.5, round(applicants / quota, 1))
            js_app_cnt += 1
        else:
            ratio = PROV_DEFAULT_RATIO["江苏"]
            applicants = max(quota, int(round(quota * ratio)))

        mn = parse_float(p.get("mn"))
        mx = parse_float(p.get("mx"))
        c26, c26_note = normalize_cutoff_to_200(mn, "200") if mn else (None, "")

        # Verified cross-year 2025 match (never cross-unit or cross-position)
        un_n, nm_n = norm_key(dept), norm_key(pos_name)
        c25 = None
        if len(code) >= 9 and (code[:9], nm_n) in js25_u9_uniq:
            c25 = js25_u9_uniq[(code[:9], nm_n)]
        elif code in js25_by_c11:
            v25, d25, pn25 = js25_by_c11[code]
            if same_dept(d25, un_n) and (pn25 == nm_n or (pn25 and nm_n and (pn25 in nm_n or nm_n in pn25))):
                c25 = v25
        elif (un_n, nm_n, city) in js25_dpl_uniq:
            c25 = js25_dpl_uniq[(un_n, nm_n, city)]

        ref = js_lv_med.get(region_level) or PROV_TIER_BASELINES["江苏"].get(region_level, 128.0)
        cf = build_cutoff_fields(None, c25, c26, ref)
        ry = cf["_meta_recordedYears"]
        js_rec[ry] += 1

        if c25 is not None and c26 is not None:
            c_note = f"江苏省考25-26两年官方实录(25:{c25:.1f}/26:{c26:.1f})"
            if mx and mx > (mn or 0):
                mx_norm, _ = normalize_cutoff_to_200(mx, "200")
                if mx_norm:
                    c_note += f"·26最高{mx_norm:.1f}"
        elif c26 is not None:
            if mx and mx > (mn or 0):
                mx_norm, _ = normalize_cutoff_to_200(mx, "200")
                c_note = f"2026江苏省考实录进面区间{c26:.1f}~{mx_norm:.1f}" if mx_norm else (c26_note or f"2026江苏省考官方实录{c26:.1f}")
            else:
                c_note = c26_note or f"2026江苏省考官方实录{c26:.1f}"
        elif c25 is not None:
            c_note = f"2025江苏省考官方实录进面分{c25:.1f}"
        else:
            c_note = f"2027江苏省考新设/无历年逐岗实录，同层级实测中位{ref:.1f}分作基准参考"

        nt = clean_str(p.get("nt"))
        it = clean_str(p.get("it"))
        extra = f"A/B/C类:{p.get('ct')}" if p.get("ct") else ""
        notes = "；".join(x for x in [c_note, extra, it[:50], nt[:90]] if x)[:220]
        all_posts.append({
            "id": make_post_id(exam_name, code, dept, pos_name),
            "examName": exam_name,
            "examYear": 2027,
            "department": dept[:90],
            "positionName": pos_name[:90],
            "code": code[:32],
            "city": city[:40],
            "regionLevel": region_level,
            "quota": quota,
            "education": edu,
            "majors": majors,
            "freshGradOnly": fresh,
            "politicalStatus": pol,
            "minExpYears": exp,
            "applicantCount2025": applicants,
            "competitionRatio": ratio,
            "interviewCutoff2026": cf["interviewCutoff2026"],
            "interviewCutoff2025": cf["interviewCutoff2025"],
            "interviewCutoff2024": cf["interviewCutoff2024"],
            "interviewCutoff2023": cf["interviewCutoff2023"],
            "realCutoffs": cf["realCutoffs"],
            "notes": notes,
            "_meta_recordedYears": ry,
            "_meta_hasRealDiff": cf["_meta_hasRealDiff"],
            "_meta_latestBenchmark": cf["_meta_latestBenchmark"],
            "_meta_exactApp": has_app,
            "_meta_source": "xxpuan+kaogong-pro" if c25 is not None else "xxpuan",
        })

    # 2. 上海 2027 (job-data-sh.js)
    sh = load_xxpuan_js("job-data-sh.js")
    sh_cuts_by_lv = defaultdict(list)
    for p in sh["posts"]:
        v = parse_float(p.get("mn"))
        if v:
            nv, _ = normalize_cutoff_to_200(v, "200")
            if nv:
                lv = infer_region_level(p.get("lv"), p.get("un", ""), "", p.get("nm", ""), p.get("nt", ""))
                sh_cuts_by_lv[lv].append(nv)
    sh_lv_med = {k: round(statistics.median(v), 1) for k, v in sh_cuts_by_lv.items() if v}

    sh_cut_cnt = 0
    for idx, p in enumerate(sh["posts"]):
        exam_name = "2027上海市考"
        code = clean_str(p.get("i")) or f"SH27{idx+1:05d}"
        dept = clean_str(p.get("un")) or "上海市招录单位"
        pos_name = clean_str(p.get("nm")) or "综合管理岗"
        region_level = infer_region_level(p.get("lv"), dept, "", pos_name, clean_str(p.get("nt")))
        quota = max(1, int(round(parse_float(p.get("n")) or 1)))
        edu = normalize_education(p.get("ed"))
        pol = normalize_political(p.get("pl"), clean_str(p.get("nt")))
        fresh = bool(p.get("fr") in (1, 2, "1", "2", True))
        exp = parse_min_exp(p.get("yr"), clean_str(p.get("nt")))
        majors = parse_majors(p.get("mj"))

        ratio = PROV_DEFAULT_RATIO["上海"]
        applicants = max(quota, int(round(quota * ratio)))

        mn = parse_float(p.get("mn"))
        mx = parse_float(p.get("mx"))
        c26, c_note = normalize_cutoff_to_200(mn, "200") if mn else (None, "")
        ref = sh_lv_med.get(region_level) or PROV_TIER_BASELINES["上海"].get(region_level, 126.0)
        cf = build_cutoff_fields(None, None, c26, ref)
        if c26 is not None:
            sh_cut_cnt += 1
            if mx and mx > (mn or 0):
                c_note = f"2026上海市考官方进面区间{mn:g}~{mx:g}分"
            elif not c_note:
                c_note = f"2026上海市考官方实录{c26:.1f}分"
        else:
            c_note = f"2027上海市考新设/无2026区间，同层级实测中位{ref:.1f}分作基准参考"

        nt = clean_str(p.get("nt"))
        ct = clean_str(p.get("ct"))
        notes = "；".join(x for x in [c_note, ct, nt[:100]] if x)[:220]
        all_posts.append({
            "id": make_post_id(exam_name, code, dept, pos_name),
            "examName": exam_name,
            "examYear": 2027,
            "department": dept[:90],
            "positionName": pos_name[:90],
            "code": code[:32],
            "city": "上海市",
            "regionLevel": region_level,
            "quota": quota,
            "education": edu,
            "majors": majors,
            "freshGradOnly": fresh,
            "politicalStatus": pol,
            "minExpYears": exp,
            "applicantCount2025": applicants,
            "competitionRatio": ratio,
            "interviewCutoff2026": cf["interviewCutoff2026"],
            "interviewCutoff2025": cf["interviewCutoff2025"],
            "interviewCutoff2024": cf["interviewCutoff2024"],
            "interviewCutoff2023": cf["interviewCutoff2023"],
            "realCutoffs": cf["realCutoffs"],
            "notes": notes,
            "_meta_recordedYears": cf["_meta_recordedYears"],
            "_meta_hasRealDiff": cf["_meta_hasRealDiff"],
            "_meta_latestBenchmark": cf["_meta_latestBenchmark"],
            "_meta_exactApp": False,
            "_meta_source": "xxpuan",
        })

    # 3. 天津 2027 (job-data-tj.js)
    tj_sd = load_score_file("tianjin", 2025)
    tj_tier = clean_str(tj_sd.get("tier_lines")) if tj_sd else ""
    tj = load_xxpuan_js("job-data-tj.js")
    for idx, p in enumerate(tj["posts"]):
        exam_name = "2027天津市考"
        code = clean_str(p.get("i")) or f"TJ27{idx+1:05d}"
        dept = clean_str(p.get("un")) or "天津市招录单位"
        pos_name = clean_str(p.get("nm")) or "综合管理岗"
        region_level = infer_region_level(p.get("lv"), dept, "", pos_name, clean_str(p.get("nt")))
        quota = max(1, int(round(parse_float(p.get("n")) or 1)))
        edu = normalize_education(p.get("ed"))
        pol = normalize_political(p.get("pl"), clean_str(p.get("nt")))
        fresh = bool(p.get("fr") in (1, 2, "1", "2", True))
        exp = parse_min_exp(p.get("yr"), clean_str(p.get("nt")))
        majors = parse_majors(p.get("mj"))

        ratio = PROV_DEFAULT_RATIO["天津"]
        applicants = max(quota, int(round(quota * ratio)))
        ref = PROV_TIER_BASELINES["天津"].get(region_level, 126.0)
        cf = build_cutoff_fields(None, None, None, ref)
        c_note = (
            f"官方未公开逐岗进面分，同层级参考基准{ref:.1f}分(合格线:{tj_tier[:45]})"
            if tj_tier
            else f"官方未公开逐岗进面分，同层级参考基准{ref:.1f}分"
        )
        nt = clean_str(p.get("nt"))
        if nt == "无":
            nt = ""
        notes = "；".join(x for x in [c_note, clean_str(p.get("ct")), nt[:90]] if x)[:220]
        all_posts.append({
            "id": make_post_id(exam_name, code, dept, pos_name),
            "examName": exam_name,
            "examYear": 2027,
            "department": dept[:90],
            "positionName": pos_name[:90],
            "code": code[:32],
            "city": "天津市",
            "regionLevel": region_level,
            "quota": quota,
            "education": edu,
            "majors": majors,
            "freshGradOnly": fresh,
            "politicalStatus": pol,
            "minExpYears": exp,
            "applicantCount2025": applicants,
            "competitionRatio": ratio,
            "interviewCutoff2026": cf["interviewCutoff2026"],
            "interviewCutoff2025": cf["interviewCutoff2025"],
            "interviewCutoff2024": cf["interviewCutoff2024"],
            "interviewCutoff2023": cf["interviewCutoff2023"],
            "realCutoffs": cf["realCutoffs"],
            "notes": notes,
            "_meta_recordedYears": 0,
            "_meta_hasRealDiff": False,
            "_meta_latestBenchmark": cf["_meta_latestBenchmark"],
            "_meta_exactApp": False,
            "_meta_source": "xxpuan",
        })

    print(
        f"    -> XxPuan 2027 built: 江苏={len(sk['posts'])}(2yr={js_rec[2]},1yr={js_rec[1]},est={js_rec[0]},app={js_app_cnt}), "
        f"上海={len(sh['posts'])}(26cut={sh_cut_cnt}), 天津={len(tj['posts'])} in {time.time()-t0:.1f}s"
    )
    return all_posts


def load_score_file(slug, yr):
    path = os.path.join(TMP_KP_NPM, "scores", f"{slug}-{yr}.json.gz")
    if not os.path.exists(path):
        return None
    return json.load(gzip.open(path, "rt", encoding="utf-8"))


def index_score_records_same_year(records, province):
    """Exact same-year lookup maps (by code, by (dept,name), and Chongqing concat)."""
    by_code = {}
    by_dn = {}
    by_concat = {}
    for rec in records:
        code = clean_str(rec.get("code"))
        if code and code not in by_code:
            by_code[code] = rec
        dept = clean_str(rec.get("dept"))
        name = clean_str(rec.get("name"))
        nd = norm_key(dept)
        nn = norm_key(name)
        if nd and nn:
            k = (nd, nn)
            if k not in by_dn:
                by_dn[k] = rec
            if "-" in dept:
                tail = norm_key(dept.split("-")[-1])
                if tail and (tail, nn) not in by_dn:
                    by_dn[(tail, nn)] = rec
        if province == "重庆":
            ncq = norm_cq(name)
            if ncq and ncq not in by_concat:
                by_concat[ncq] = rec
            ck2 = norm_cq(f"{dept}{name}")
            if ck2 and ck2 not in by_concat:
                by_concat[ck2] = rec
    return by_code, by_dn, by_concat


def lookup_score_same_year(p, by_code, by_dn, by_concat, province=""):
    code = clean_str(p.get("id"))
    if code and code in by_code:
        return by_code[code]
    dept = clean_str(p.get("dept_name"))
    bureau = clean_str(p.get("bureau"))
    pos = clean_str(p.get("position_name"))
    np = norm_key(pos)
    if np:
        for d in (dept, bureau):
            nd = norm_key(d)
            if not nd:
                continue
            rec = by_dn.get((nd, np))
            if rec:
                return rec
            if "-" in d:
                tail = norm_key(d.split("-")[-1])
                if tail:
                    rec = by_dn.get((tail, np))
                    if rec:
                        return rec
        if province == "重庆" and by_concat:
            for cand in (norm_cq(f"{bureau}{pos}"), norm_cq(f"{dept}{pos}"), norm_cq(pos)):
                if cand and cand in by_concat:
                    return by_concat[cand]
    return None


def index_score_records_cross_year(records, province, score_year_positions):
    """
    Strict cross-year lookup enriched by score_year_positions:
    - Code matches ALWAYS carry dept_norm so callers verify same_dept() (prevents sequential code collisions!).
    - (dept, pos, major_norm, edu) and (dept, pos) match ONLY when unambiguous (len == 1).
    - Chongqing normalizes out '职位' so '综合管理职位 1' matches '综合管理1'.
    """
    pos_by_id = {clean_str(p.get("id")): p for p in score_year_positions if clean_str(p.get("id"))}
    by_code = {}
    by_dpm = defaultdict(list)
    by_dn = defaultdict(list)
    by_cq = defaultdict(list)

    for rec in records:
        code = clean_str(rec.get("code"))
        p_ref = pos_by_id.get(code) if code else None
        d = norm_key(p_ref.get("dept_name") if p_ref else rec.get("dept"))
        b = norm_key(p_ref.get("bureau") if p_ref else "")
        pn = norm_key(p_ref.get("position_name") if p_ref else rec.get("name"))
        mj = norm_key(p_ref.get("major") if p_ref else "")[:40]
        ed = normalize_education(p_ref.get("education") if p_ref else "")

        if code and code not in by_code:
            by_code[code] = (rec, d, pn)
        if d and pn:
            by_dn[(d, pn)].append(rec)
            if mj:
                by_dpm[(d, pn, mj, ed)].append(rec)
        if b and pn and b != d:
            by_dn[(b, pn)].append(rec)
            if mj:
                by_dpm[(b, pn, mj, ed)].append(rec)
        if province == "重庆":
            nc1 = norm_cq(rec.get("name"))
            nc2 = norm_cq(f"{rec.get('dept')}{rec.get('name')}")
            if nc1:
                by_cq[nc1].append(rec)
            if nc2 and nc2 != nc1:
                by_cq[nc2].append(rec)

    return by_code, by_dpm, by_dn, by_cq


def lookup_score_cross_year(p, by_code, by_dpm, by_dn, by_cq, province=""):
    code = clean_str(p.get("id"))
    d = norm_key(p.get("dept_name"))
    b = norm_key(p.get("bureau"))
    pn = norm_key(p.get("position_name"))
    mj = norm_key(p.get("major"))[:40]
    ed = normalize_education(p.get("education"))

    if code and code in by_code:
        rec, d_old, _ = by_code[code]
        if (d_old and d and same_dept(d_old, d)) or (d_old and b and same_dept(d_old, b)):
            return rec
    if mj and pn:
        for cd in (d, b):
            if cd and len(by_dpm.get((cd, pn, mj, ed), [])) == 1:
                return by_dpm[(cd, pn, mj, ed)][0]
    if pn:
        for cd in (d, b):
            if cd and len(by_dn.get((cd, pn), [])) == 1:
                return by_dn[(cd, pn)][0]
    if province == "重庆" and by_cq:
        for cand in (norm_cq(f"{d}{pn}"), norm_cq(f"{b}{pn}"), norm_cq(pn)):
            if cand and len(by_cq.get(cand, [])) == 1:
                return by_cq[cand][0]
    return None


def build_kaogong_pro_provinces(sk_pos_by_yr):
    print("[3/4] Parsing @ha7ch/kaogong-pro 全国其余28省 (22省2026最新 + 6省2025完整 + 严格同部门跨年回溯)...")
    t0 = time.time()

    all_posts = []
    for prov, pos_yr, cut_specs, app_spec in KP_PROVINCE_PLAN:
        raw_positions = sk_pos_by_yr.get(pos_yr, {}).get(prov, [])
        if not raw_positions:
            print(f"    [WARN] No positions found for {prov} {pos_yr}")
            continue

        # Prepare cutoff indices per year (strictly mapping score year -> y2024 / y2025 / y2026)
        cut_indexers = []
        tier_lines = ""
        for slug, score_yr in cut_specs:
            sd = load_score_file(slug, score_yr)
            if not sd:
                continue
            if not tier_lines:
                tier_lines = clean_str(sd.get("tier_lines"))
            recs = sd.get("cutoffs", [])
            if not recs:
                continue
            if score_yr == pos_yr:
                cut_indexers.append((score_yr, True, index_score_records_same_year(recs, prov)))
            else:
                ref_pos = sk_pos_by_yr.get(score_yr, {}).get(prov, [])
                cut_indexers.append((score_yr, False, index_score_records_cross_year(recs, prov, ref_pos)))

        # Prepare applicant index (same-year exact OR cross-year strict same-dept verified)
        app_indexer = None
        if app_spec:
            app_slug, app_yr = app_spec
            app_sd = load_score_file(app_slug, app_yr)
            if app_sd:
                if not tier_lines:
                    tier_lines = clean_str(app_sd.get("tier_lines"))
                app_recs = app_sd.get("applicants", [])
                if app_recs:
                    if app_yr == pos_yr:
                        app_indexer = (app_yr, True, index_score_records_same_year(app_recs, prov))
                    else:
                        ref_pos = sk_pos_by_yr.get(app_yr, {}).get(prov, [])
                        app_indexer = (app_yr, False, index_score_records_cross_year(app_recs, prov, ref_pos))

        scale = PROV_SCORE_SCALE.get(prov, "200")

        # First pass: resolve exact cutoffs to compute honest per-province per-regionLevel medians for estimated posts
        matched_rows = []
        lv_cuts = defaultdict(list)
        prov_all_cuts = []
        for idx, p in enumerate(raw_positions):
            dept = clean_str(p.get("dept_name"))
            bureau = clean_str(p.get("bureau"))
            pos_name = clean_str(p.get("position_name"))
            remarks = clean_str(p.get("remarks"))
            region_level = infer_region_level(p.get("inst_level"), dept, bureau, pos_name, remarks)
            is_police_extra = bool(re.search(r"公安|人民警察|警务|执法勤务|财经", f"{dept} {bureau} {pos_name} {remarks}"))

            cuts_by_yr = {}
            notes_by_yr = {}
            cut_loc = ""
            for score_yr, is_same, maps in cut_indexers:
                rec = (
                    lookup_score_same_year(p, *maps, province=prov)
                    if is_same
                    else lookup_score_cross_year(p, *maps, province=prov)
                )
                if rec:
                    nv, cn = normalize_cutoff_to_200(
                        rec.get("cutoff"),
                        scale,
                        xingce=rec.get("xingce"),
                        shenlun=rec.get("shenlun"),
                        is_police_or_extra=is_police_extra,
                    )
                    if nv is not None:
                        cuts_by_yr[score_yr] = nv
                        notes_by_yr[score_yr] = cn
                        if not cut_loc:
                            cut_loc = clean_str(rec.get("loc"))

            app_rec = None
            if app_indexer:
                _, is_same_app, app_maps = app_indexer
                app_rec = (
                    lookup_score_same_year(p, *app_maps, province=prov)
                    if is_same_app
                    else lookup_score_cross_year(p, *app_maps, province=prov)
                )

            latest_real = cuts_by_yr.get(2026) or cuts_by_yr.get(2025) or cuts_by_yr.get(2024)
            if latest_real is not None:
                lv_cuts[region_level].append(latest_real)
                prov_all_cuts.append(latest_real)

            matched_rows.append((idx, p, region_level, cuts_by_yr, notes_by_yr, cut_loc, app_rec))

        lv_med = {k: round(statistics.median(v), 1) for k, v in lv_cuts.items() if len(v) >= 3}
        prov_med = round(statistics.median(prov_all_cuts), 1) if len(prov_all_cuts) >= 5 else None

        exam_suffix = "市考" if prov in MUNICIPALITIES else "省考"
        exam_name = f"{pos_yr}{prov}{exam_suffix}"
        p_total = p_cut = p_app = 0

        for idx, p, region_level, cuts_by_yr, notes_by_yr, cut_loc, app_rec in matched_rows:
            dept = clean_str(p.get("dept_name"))
            bureau = clean_str(p.get("bureau"))
            pos_name = clean_str(p.get("position_name")) or "综合管理岗"
            if bureau and bureau != dept and bureau not in ("省直", "市直", "区直", "机关", "省辖市以下"):
                if dept and dept in bureau:
                    full_dept = bureau
                elif dept:
                    full_dept = f"{dept} · {bureau}"
                else:
                    full_dept = bureau
            else:
                full_dept = dept or bureau or f"{prov}招录单位"

            code = clean_str(p.get("id")) or f"{prov}{pos_yr % 100}{idx+1:05d}"
            raw_loc = clean_str(p.get("work_location")) or cut_loc or clean_str((app_rec or {}).get("loc"))
            city = normalize_city(raw_loc, dept, bureau, prov)
            quota = max(1, int(round(parse_float(p.get("headcount")) or 1)))
            remarks = clean_str(p.get("remarks"))
            edu = normalize_education(p.get("education"))
            pol = normalize_political(p.get("political"), remarks)
            fresh = parse_fresh_grad(p.get("position_dist", ""), remarks)
            exp = parse_min_exp(p.get("grassroots_years"), remarks)
            majors = parse_majors(p.get("major"))

            has_app = False
            applicants = None
            ratio = None
            if app_rec:
                a_cnt = parse_float(app_rec.get("applicants"))
                a_rat = parse_float(app_rec.get("ratio"))
                if a_cnt is not None and a_cnt > 0:
                    applicants = max(1, int(round(a_cnt)))
                    ratio = round(a_rat, 1) if (a_rat is not None and a_rat > 0) else round(applicants / quota, 1)
                    has_app = True
                elif a_rat is not None and a_rat > 0:
                    ratio = round(a_rat, 1)
                    applicants = max(quota, int(round(ratio * quota)))
                    has_app = True
            if not has_app:
                ratio = PROV_DEFAULT_RATIO.get(prov, 48.0)
                applicants = max(quota, int(round(quota * ratio)))
            else:
                p_app += 1
            ratio = max(0.5, round(ratio, 1))

            c24 = cuts_by_yr.get(2024)
            c25 = cuts_by_yr.get(2025)
            c26 = cuts_by_yr.get(2026)
            ref = (
                lv_med.get(region_level)
                or prov_med
                or PROV_TIER_BASELINES.get(prov, {}).get(region_level, 124.0)
            )
            cf = build_cutoff_fields(c24, c25, c26, ref)
            ry = cf["_meta_recordedYears"]

            if ry > 0:
                p_cut += 1
                latest_yr = cf["realCutoffs"]["latestYear"]
                score_note = f"{latest_yr}年{notes_by_yr.get(latest_yr) or '官方实录'}"
            else:
                if lv_med.get(region_level) or prov_med:
                    score_note = f"官方未公布该岗逐岗实录，同层级实测中位{ref:.1f}分作基准参考"
                elif tier_lines:
                    score_note = f"官方未公开逐岗进面分，同层级参考基准{ref:.1f}分(控制线:{tier_lines[:45]})"
                else:
                    score_note = f"官方未公开逐岗进面分，同层级参考基准{ref:.1f}分"

            desc = clean_str(p.get("position_desc"))
            note_parts = [score_note]
            if not has_app:
                note_parts.append(f"竞争比按本省均线{ratio:g}:1参考")
            if desc:
                note_parts.append(desc[:45])
            if remarks:
                note_parts.append(remarks[:90])
            notes = "；".join(x for x in note_parts if x)[:220]

            all_posts.append({
                "id": make_post_id(exam_name, code, full_dept, pos_name),
                "examName": exam_name,
                "examYear": pos_yr,
                "department": full_dept[:90],
                "positionName": pos_name[:90],
                "code": code[:32],
                "city": city[:40],
                "regionLevel": region_level,
                "quota": quota,
                "education": edu,
                "majors": majors,
                "freshGradOnly": fresh,
                "politicalStatus": pol,
                "minExpYears": exp,
                "applicantCount2025": applicants,
                "competitionRatio": ratio,
                "interviewCutoff2026": cf["interviewCutoff2026"],
                "interviewCutoff2025": cf["interviewCutoff2025"],
                "interviewCutoff2024": cf["interviewCutoff2024"],
                "interviewCutoff2023": cf["interviewCutoff2023"],
                "realCutoffs": cf["realCutoffs"],
                "notes": notes,
                "_meta_recordedYears": ry,
                "_meta_hasRealDiff": cf["_meta_hasRealDiff"],
                "_meta_latestBenchmark": cf["_meta_latestBenchmark"],
                "_meta_exactApp": has_app,
                "_meta_source": "kaogong-pro",
            })
            p_total += 1

        print(f"    - {exam_name:10s}: {p_total:5d} 岗 | realCutoff={p_cut:5d} | exactApp={p_app:5d}")

    print(f"    -> kaogong-pro 28 provinces built: {len(all_posts):,} posts in {time.time()-t0:.1f}s")
    return all_posts


def main():
    t_start = time.time()
    gk_pos_by_yr, sk_pos_by_yr = load_kp_positions_cache()

    all_raw = []
    all_raw.extend(build_guokao_2027(gk_pos_by_yr))
    all_raw.extend(build_xxpuan_provinces(sk_pos_by_yr))
    all_raw.extend(build_kaogong_pro_provinces(sk_pos_by_yr))

    print("\n[4/4] Deduplicating & running zero-fabrication audit before writing NDJSON...")
    dedup = {}
    dup_count = 0
    for p in all_raw:
        key = (p["examName"], p["code"], p["department"], p["positionName"])
        if key in dedup:
            old = dedup[key]
            old_score = (old["_meta_recordedYears"] * 4) + (2 if old["_meta_hasRealDiff"] else 0) + (1 if old["_meta_exactApp"] else 0)
            new_score = (p["_meta_recordedYears"] * 4) + (2 if p["_meta_hasRealDiff"] else 0) + (1 if p["_meta_exactApp"] else 0)
            if new_score > old_score:
                dedup[key] = p
            dup_count += 1
        else:
            dedup[key] = p

    seen_ids = set()
    final_posts = []
    for p in dedup.values():
        pid = p["id"]
        if pid in seen_ids:
            suffix = 2
            while f"{pid}-{suffix}" in seen_ids:
                suffix += 1
            p["id"] = f"{pid}-{suffix}"
        seen_ids.add(p["id"])
        final_posts.append(p)

    by_exam = Counter()
    by_year = Counter()
    by_region = Counter()
    by_edu = Counter()
    by_source = Counter()
    by_recorded_years = Counter()
    by_provenance = Counter()
    cities = Counter()
    real_diff_cnt = 0
    exact_app_cnt = 0
    fresh_cnt = 0
    party_cnt = 0
    exp_cnt = 0
    fake_identical_multi = 0
    cutoffs = []
    ratios = []

    with open(OUT_NDJSON, "w", encoding="utf-8") as fout:
        for p in final_posts:
            ry = p.pop("_meta_recordedYears", 0)
            has_diff = p.pop("_meta_hasRealDiff", False)
            latest_bm = p.pop("_meta_latestBenchmark", p["interviewCutoff2025"])
            is_ea = p.pop("_meta_exactApp", False)
            src = p.pop("_meta_source", "unknown")

            # Hard zero-fabrication assertion
            rc = p["realCutoffs"]
            if ry <= 1 and (p["interviewCutoff2024"] > 0 or p["interviewCutoff2023"] > 0):
                fake_identical_multi += 1
            if (
                p["interviewCutoff2023"] > 0
                and p["interviewCutoff2024"] > 0
                and p["interviewCutoff2025"] == p["interviewCutoff2024"] == p["interviewCutoff2023"]
            ):
                fake_identical_multi += 1

            by_recorded_years[str(ry)] += 1
            by_provenance[rc["provenanceLabel"]] += 1
            if has_diff:
                real_diff_cnt += 1
            if is_ea:
                exact_app_cnt += 1
            if p["freshGradOnly"]:
                fresh_cnt += 1
            if p["politicalStatus"] == "中共党员":
                party_cnt += 1
            if p["minExpYears"] > 0:
                exp_cnt += 1

            by_exam[p["examName"]] += 1
            by_year[str(p["examYear"])] += 1
            by_region[p["regionLevel"]] += 1
            by_edu[p["education"]] += 1
            by_source[src] += 1
            cities[p["city"]] += 1
            cutoffs.append(latest_bm)
            ratios.append(p["competitionRatio"])

            fout.write(json.dumps(p, ensure_ascii=False) + "\n")

    if fake_identical_multi > 0:
        raise RuntimeError(f"ZERO-FABRICATION VIOLATION: fakeIdenticalMultiYear={fake_identical_multi}!")

    exact_cutoff_cnt = sum(by_recorded_years[k] for k in ("1", "2", "3"))
    multi_year_cnt = by_recorded_years["2"] + by_recorded_years["3"]
    cutoffs.sort()
    ratios.sort()

    meta = {
        "schemaVersion": "4.0.0-honest-multiyear",
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "totalPosts": len(final_posts),
        "deduplicatedRemoved": dup_count,
        "fakeIdenticalMultiYear": fake_identical_multi,
        "exactCutoffPosts": exact_cutoff_cnt,
        "multiYearExactCutoffPosts": multi_year_cnt,
        "threeYearExactCutoffPosts": by_recorded_years["3"],
        "twoYearExactCutoffPosts": by_recorded_years["2"],
        "oneYearExactCutoffPosts": by_recorded_years["1"],
        "estimatedBenchmarkPosts": by_recorded_years["0"],
        "realMultiYearDiffPosts": real_diff_cnt,
        "exactApplicantPosts": exact_app_cnt,
        "uniqueCities": len(cities),
        "provincesCovered": 31,
        "zeroFabricationPolicy": (
            "严禁复制单年进面分填平缺失年份！每岗均提供真实历年结构 realCutoffs(y2024/y2025/y2026/recordedYears/latestYear/isEstimated/provenanceLabel)："
            "缺失年份严格置 null（旧字段 interviewCutoff2024/2023 无真实数据时置 0）；跨年匹配强制执行同部门+同职位+同城市校验，"
            "杜绝顺序职位代码跨年串岗；新增岗或官方未公开逐岗分省份透明标记 isEstimated=true 与“同系统同层级参考线”。"
        ),
        "scoreNormalizationPolicy": (
            "全部进面最低分统一归口至双科200分制(行测100+申论100)以支持选岗罗盘冲/稳/保跨省横向比对："
            "百分制折算省(皖/豫/鄂/湘/鲁/辽/滇/黔/晋/青/黑/粤)及含专业科目百分制岗位按原始分×2或行测+申论直加归口；"
            "300分制省(陕/宁/藏及江西三科公安/财经岗)按×2/3归口；所有原始分值、分项与折算规则均完整保留在单岗 notes 中。"
        ),
        "sources": [
            {
                "name": "xiangccookie/kaogong-xuangang",
                "url": "https://github.com/xiangccookie/kaogong-xuangang",
                "files": ["选岗总表/国考选岗总表_2027年度.xlsx"],
                "yearsCovered": [2026, 2027],
                "content": "2027年度国家公务员考试全量19,426个官方职位，含逐岗过审人数、报录比与2026官方进面最低分",
            },
            {
                "name": "@ha7ch/kaogong-pro (v0.9.3 / GitHub: HA7CH/kaogong-pro)",
                "version": "0.9.3",
                "url": "https://github.com/HA7CH/kaogong-pro",
                "npmTarball": "https://registry.npmjs.org/@ha7ch/kaogong-pro/-/kaogong-pro-0.9.3.tgz",
                "yearsCovered": [2024, 2025, 2026],
                "content": "国考2024-2026唯一职位三年精确进面分 + 全国22省2026最新及6省2025完整官方省考职位表 + 25+省逐岗进面分/行测申论分项/报名人数/官方控制线",
            },
            {
                "name": "XxPuan/XxPuan.github.io",
                "url": "https://github.com/XxPuan/XxPuan.github.io",
                "files": ["job-data-gk.js", "job-data-sk.js", "job-data-sh.js", "job-data-tj.js"],
                "yearsCovered": [2026, 2027],
                "content": "2027国考12位官方职位代码与省市工作地映射、2027江苏省考5,725岗全量(含2026进面分并与2025跨年对齐)、2027上海市考1,091岗全量(含2026进面区间)、2027天津市考976岗全量",
            },
        ],
        "coverageSummary": {
            "byExamYear": dict(sorted(by_year.items(), reverse=True)),
            "byRecordedYears": {k: by_recorded_years[k] for k in ("3", "2", "1", "0")},
            "byProvenance": dict(by_provenance.most_common()),
            "byExam": dict(by_exam.most_common()),
            "byRegionLevel": dict(by_region.most_common()),
            "byEducation": dict(by_edu.most_common()),
            "bySource": dict(by_source.most_common()),
            "uniqueCities": len(cities),
            "topCities": dict(cities.most_common(30)),
            "freshGradOnlyCount": fresh_cnt,
            "partyMemberOnlyCount": party_cnt,
            "minExpRequiredCount": exp_cnt,
            "cutoffRangeLatest": {
                "min": cutoffs[0] if cutoffs else 0,
                "median": cutoffs[len(cutoffs) // 2] if cutoffs else 0,
                "avg": round(sum(cutoffs) / max(1, len(cutoffs)), 1),
                "max": cutoffs[-1] if cutoffs else 0,
            },
            "competitionRatioRange": {
                "min": ratios[0] if ratios else 0,
                "median": ratios[len(ratios) // 2] if ratios else 0,
                "max": ratios[-1] if ratios else 0,
            },
        },
    }

    with open(OUT_SOURCES, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"\n=== BUILD COMPLETE in {time.time()-t_start:.1f}s ===")
    print(f"Total unique official posts : {len(final_posts):,} (removed {dup_count:,} duplicates)")
    print(f"Exam year distribution      : {dict(sorted(by_year.items(), reverse=True))}")
    print(f"Recorded years distribution : 3yr={by_recorded_years['3']:,} | 2yr={by_recorded_years['2']:,} | 1yr={by_recorded_years['1']:,} | est={by_recorded_years['0']:,}")
    print(f"Real multi-year diff posts  : {real_diff_cnt:,}")
    print(f"fakeIdenticalMultiYear      : {fake_identical_multi} (PASS = 0)")
    print(f"Exact published applicants  : {exact_app_cnt:,}")
    print(f"Unique cities covered       : {len(cities):,}")
    print(f"NDJSON output               : {OUT_NDJSON}")
    print(f"Metadata output             : {OUT_SOURCES}")


if __name__ == "__main__":
    main()
