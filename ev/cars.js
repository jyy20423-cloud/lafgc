/* 차량 목록 — [모델, 차종(그림), 영어 이름] · 차종: cuv 크로스오버, sedan 세단, suv SUV, truck 트럭, van 미니밴
   새 모델은 줄을 하나 더하면 됩니다. 제조사 이름에 / 가 있으면 모델 이름만 화면에 나옵니다. */
window.KINDS = [['cuv', '크로스오버', 'Crossover'], ['sedan', '세단', 'Sedan'], ['suv', 'SUV', 'SUV'], ['truck', '트럭', 'Truck'], ['van', '미니밴', 'Minivan']];
window.CARS = {
  '테슬라': { en: 'Tesla', m: [['모델 Y', 'cuv', 'Model Y'], ['모델 3', 'sedan', 'Model 3'], ['모델 S', 'sedan', 'Model S'], ['모델 X', 'suv', 'Model X'], ['사이버트럭', 'truck', 'Cybertruck']] },
  '현대': { en: 'Hyundai', m: [['아이오닉 5', 'cuv', 'IONIQ 5'], ['아이오닉 6', 'sedan', 'IONIQ 6'], ['아이오닉 9', 'suv', 'IONIQ 9'], ['코나 일렉트릭', 'cuv', 'Kona Electric'], ['투싼 PHEV', 'suv', 'Tucson PHEV'], ['싼타페 PHEV', 'suv', 'Santa Fe PHEV']] },
  '기아': { en: 'Kia', m: [['EV6', 'cuv'], ['EV9', 'suv'], ['EV3', 'cuv'], ['EV4', 'sedan'], ['니로 EV', 'cuv', 'Niro EV'], ['니로 PHEV', 'cuv', 'Niro PHEV'], ['스포티지 PHEV', 'suv', 'Sportage PHEV'], ['쏘렌토 PHEV', 'suv', 'Sorento PHEV']] },
  '제네시스': { en: 'Genesis', m: [['GV60', 'cuv'], ['GV70 일렉트리파이드', 'suv', 'Electrified GV70'], ['G80 일렉트리파이드', 'sedan', 'Electrified G80']] },
  '토요타': { en: 'Toyota', m: [['bZ4X / bZ', 'cuv'], ['프리우스 프라임 / PHEV', 'sedan', 'Prius Prime / PHEV'], ['RAV4 프라임 / PHEV', 'suv', 'RAV4 Prime / PHEV']] },
  '렉서스': { en: 'Lexus', m: [['RZ', 'cuv'], ['NX 450h+', 'suv'], ['RX 450h+', 'suv'], ['TX 550h+', 'suv']] },
  '혼다': { en: 'Honda', m: [['프롤로그', 'suv', 'Prologue'], ['클래리티', 'sedan', 'Clarity']] },
  '닛산': { en: 'Nissan', m: [['리프', 'cuv', 'Leaf'], ['아리야', 'cuv', 'Ariya']] },
  '스바루': { en: 'Subaru', m: [['솔테라', 'cuv', 'Solterra']] },
  '쉐보레': { en: 'Chevrolet', m: [['볼트 EV', 'cuv', 'Bolt EV'], ['볼트 EUV', 'cuv', 'Bolt EUV'], ['볼트 PHEV', 'sedan', 'Volt'], ['이쿼녹스 EV', 'cuv', 'Equinox EV'], ['블레이저 EV', 'suv', 'Blazer EV'], ['실버라도 EV', 'truck', 'Silverado EV']] },
  '포드': { en: 'Ford', m: [['머스탱 마하-E', 'cuv', 'Mustang Mach-E'], ['F-150 라이트닝', 'truck', 'F-150 Lightning'], ['이스케이프 PHEV', 'suv', 'Escape PHEV'], ['E-트랜짓', 'van', 'E-Transit']] },
  'GMC / 캐딜락': { en: 'GMC / Cadillac', m: [['캐딜락 리릭', 'suv', 'Cadillac Lyriq'], ['캐딜락 옵틱', 'cuv', 'Cadillac Optiq'], ['캐딜락 비스틱', 'suv', 'Cadillac Vistiq'], ['에스컬레이드 IQ', 'suv', 'Cadillac Escalade IQ'], ['GMC 허머 EV', 'truck', 'GMC Hummer EV'], ['GMC 시에라 EV', 'truck', 'GMC Sierra EV']] },
  '크라이슬러 / 지프': { en: 'Chrysler / Jeep', m: [['크라이슬러 퍼시피카 하이브리드', 'van', 'Chrysler Pacifica Hybrid'], ['지프 랭글러 4xe', 'suv', 'Jeep Wrangler 4xe'], ['지프 그랜드 체로키 4xe', 'suv', 'Jeep Grand Cherokee 4xe'], ['지프 왜고니어 S', 'suv', 'Jeep Wagoneer S']] },
  'BMW': { en: 'BMW', m: [['i4', 'sedan'], ['i5', 'sedan'], ['i7', 'sedan'], ['iX', 'suv'], ['i3', 'cuv'], ['330e / 530e', 'sedan'], ['X5 PHEV', 'suv']] },
  '벤츠': { en: 'Mercedes-Benz', m: [['EQB', 'suv'], ['EQE 세단', 'sedan', 'EQE Sedan'], ['EQE SUV', 'suv'], ['EQS 세단', 'sedan', 'EQS Sedan'], ['EQS SUV', 'suv'], ['GLC PHEV', 'suv'], ['CLA 전기', 'sedan', 'CLA Electric']] },
  '아우디': { en: 'Audi', m: [['Q4 e-tron', 'cuv'], ['Q6 e-tron', 'suv'], ['Q8 e-tron', 'suv'], ['e-tron GT', 'sedan'], ['Q5 PHEV', 'suv']] },
  '폭스바겐': { en: 'Volkswagen', m: [['ID.4', 'cuv'], ['ID. 버즈', 'van', 'ID. Buzz'], ['e-골프', 'cuv', 'e-Golf']] },
  '볼보': { en: 'Volvo', m: [['EX30', 'cuv'], ['EX40 / XC40', 'cuv'], ['EX90', 'suv'], ['XC60 PHEV', 'suv'], ['XC90 PHEV', 'suv']] },
  '포르쉐': { en: 'Porsche', m: [['타이칸', 'sedan', 'Taycan'], ['마칸 전기', 'suv', 'Macan Electric'], ['카이엔 PHEV', 'suv', 'Cayenne PHEV']] },
  '리비안': { en: 'Rivian', m: [['R1S', 'suv'], ['R1T', 'truck'], ['R2', 'suv']] },
  '루시드 / 폴스타': { en: 'Lucid / Polestar', m: [['루시드 에어', 'sedan', 'Lucid Air'], ['루시드 그래비티', 'suv', 'Lucid Gravity'], ['폴스타 2', 'sedan', 'Polestar 2'], ['폴스타 3', 'suv', 'Polestar 3'], ['폴스타 4', 'cuv', 'Polestar 4']] }
};
