// 시공 사진 — 구글 드라이브 '공사 사진' 폴더에서 고른 현장·공장 사진.
// 현장 이름이 사진 안에서 확인되는 경우(라펜트힐)만 공사명을 붙이고, 나머지는 보이는 내용만 적는다.
export const GALLERY = [
  { slug: 'curtain-wall', name: '커튼월·유리 외벽', biz: 'curtain-wall',
    lead: '스틱 커튼월과 유리 외벽 현장입니다. 멀리언을 세우는 단계부터 유리를 끼워 마감한 모습까지 모았습니다.',
    photos: [
      ['site-glass-wall', '안뜰을 둘러싼 유리 커튼월 외벽'],
      ['site-office-glass', '업무시설 외벽 커튼월과 저층부 대형 창호, 마감 후 모습'],
      ['site-office-winter', '고소작업차를 대고 커튼월을 설치하는 겨울철 현장'],
      ['site-blue-glass', '저층부 외벽에 유리와 판넬을 끼워 가는 중인 커튼월'],
      ['site-fins-glass', '세로 핀과 유리가 번갈아 이어지는 외벽, 보호 필름을 떼기 전'],
      ['site-curtainwall-frames', '유리를 끼우기 전 멀리언과 트랜섬을 세운 상태'],
      ['site-twostory-cw', '2개 층 높이로 이어지는 저층부 커튼월 프레임'],
      ['site-glazing-interior', '실내 쪽에서 본 대형 커튼월 프레임 설치 작업'],
      ['site-interior-row', '길게 이어지는 저층부 커튼월 프레임, 필름을 붙인 채 설치'],
    ] },
  { slug: 'curved', name: '곡면 커튼월·곡면 창호', biz: 'curtain-wall',
    lead: '건물 모서리나 안뜰이 둥글게 돌아가는 현장입니다. 곡면 프레임은 공장에서 가조립해 맞춘 뒤 내보냅니다.',
    photos: [
      ['site-curved-glass', '곡면으로 돌아가는 2개 층 유리 외벽, 마감 후 모습'],
      ['site-curved-court', '원형 안뜰을 따라 이어지는 곡면 커튼월'],
      ['site-curved-install', '곡면 벽을 따라 커튼월 프레임을 세우는 작업'],
      ['site-curved-cw-lift', '작업대에 올라 곡면 커튼월 프레임 상부를 고정하는 모습'],
      ['site-curved-cw', '곡면 커튼월 프레임 양중'],
      ['site-curved-apartment', '곡면 모서리에 창호가 들어간 주상복합 외관'],
      ['fab-curved-assembly', '공장에서 곡면 프레임을 가조립해 맞추는 과정'],
    ] },
  { slug: 'apartment', name: '알루미늄 창호·공동주택', biz: 'aluminum-window',
    lead: '아파트와 주상복합, 부대시설에 들어간 알루미늄 창호입니다. 같은 규격이 반복되는 창은 동별로 묶어 출하하고 층별로 올려 설치합니다.',
    photos: [
      ['site-highrise', '고층 아파트 외벽 창호 설치를 마친 동'],
      ['site-apartment-complex', '창호 공사를 마친 아파트 단지'],
      ['site-apartment-install', '저층부 외장 프레임과 세대 창호를 함께 설치하는 현장'],
      ['site-highrise-install', '고층 아파트 측벽에 외장 프레임을 세워 올라가는 중'],
      ['site-highrise-done', '측벽 외장 프레임 공사를 마친 고층 동'],
      ['site-lift-install', '고소작업차로 고층부 창호를 설치하는 모습'],
      ['site-apartment', '아파트 현장 창호 설치'],
      ['site-project-window', '프로젝트창 설치'],
      ['site-interior-frames', '부대시설 창호 프레임'],
    ] },
  { slug: 'storefront', name: '상가·저층부·출입구', biz: 'entrance',
    lead: '근린생활시설 상가 전면과 출입구, 모서리 유리 박스처럼 저층부에 들어가는 창호입니다.',
    photos: [
      ['site-storefront-row', '상가 전면 창호와 출입문이 이어지는 저층부, 마감 후'],
      ['site-glass-corner', '건물 모서리를 감싸는 유리 박스 창호'],
      ['site-storefront', '저층부 상가 전면 프레임과 유리도어'],
      ['site-winter-install', '저층부 대형 창호 프레임을 길게 이어 세우는 겨울철 현장'],
      ['site-winter-frames', '눈 내린 현장의 저층부 창호 프레임'],
      ['site-lowrise-frames', '유리를 끼우기 전 저층부 창호 프레임'],
      ['site-frames-tall', '동 출입구 주변 프레임'],
    ] },
  { slug: 'metal', name: '금속 외장', biz: 'metal-work',
    lead: '창호와 맞닿는 외벽 패널, 루버, 그릴, 후레싱 같은 금속 마감입니다.',
    photos: [
      ['site-facade', '외장 패널과 커튼월을 시공 중인 건물'],
      ['site-louver', '외벽에 설치한 알루미늄 루버와 시트 패널'],
      ['site-grille', '외벽 그릴창'],
      ['detail-corner', '외벽 코너 후레싱 상세'],
    ] },
  { slug: 'system', name: '시스템창호', biz: 'system-window',
    lead: '시스템창호 프로파일을 가공해 곡면 창으로 만든 현장입니다. 창짝 하드웨어까지 공장에서 맞춰 보냅니다.',
    photos: [
      ['site-system-window-curved', '곡면 벽체에 설치한 시스템창호, 실내 쪽에서 본 모습'],
      ['fab-system-curved', '공장에서 곡면으로 가공한 시스템창호 프레임'],
      ['fab-curved-frames', '출하를 기다리는 곡면 창호 프레임'],
    ] },
  { slug: 'factory', name: '제작·자재·출하', biz: null,
    lead: '함평 공장에서 프로파일을 가공하고 현장별로 묶어 내보내는 과정입니다.',
    photos: [
      ['factory-profiles', '생산동에 쌓아 둔 커튼월용 알루미늄 프로파일'],
      ['detail-thermal-profile', '단열재가 들어간 커튼월 프로파일 단면'],
      ['fab-steel-mullion', '스틸 보강재를 넣은 커튼월 멀리언'],
      ['yard-steel-alu', '출하를 앞둔 알루미늄 바와 스틸 보강재'],
      ['fab-packed', '가공을 마치고 부위별로 묶은 부재'],
      ['shipping', '현장으로 나가는 자재'],
      ['site-material', '현장에 반입한 멀리언'],
    ] },
];

// 시공 사례 글에 붙이는 사진. 사진 속 현장 표지로 확인한 현장만 넣는다.
export const POST_PHOTOS = {
  'case-gwangju-lapenthill': [
    ['case-lapenthill-tower', '광주 월계동 주상복합(라펜트힐) 저층부와 주동, 준공 전 외관'],
    ['case-lapenthill-podium', '도로 쪽에서 본 저층부 근린생활시설 창호'],
  ],
};

// 고객별 안내 페이지에 붙이는 사진 세 장
export const AUD_SHOTS = {
  contractors: [['site-winter-install', '저층부 창호 프레임을 길게 이어 세우는 현장'], ['site-lift-install', '고소작업차로 고층부 창호를 설치하는 모습'], ['yard-steel-alu', '현장별로 묶어 출하를 기다리는 부재']],
  architects: [['site-curved-court', '원형 안뜰을 따라 이어지는 곡면 커튼월'], ['site-fins-glass', '세로 핀과 유리가 번갈아 이어지는 외벽'], ['detail-thermal-profile', '단열재가 들어간 커튼월 프로파일 단면']],
  owners: [['site-office-glass', '업무시설 외벽 커튼월, 마감 후'], ['site-storefront-row', '상가 전면 창호와 출입문'], ['site-glass-corner', '건물 모서리를 감싸는 유리 박스 창호']],
  public: [['factory-profiles', '함평 공장에서 가공하는 알루미늄 프로파일'], ['fab-steel-mullion', '스틸 보강재를 넣은 커튼월 멀리언'], ['site-glass-wall', '안뜰을 둘러싼 유리 커튼월 외벽']],
};
