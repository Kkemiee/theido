/* THEIDO batik effects: colourways, medallion, marquee, spotlight, tilt, reveal, cursor.
   Works on every page except the e-card viewer. Respects "reduce motion". */
(function () {
  var root = document.documentElement;
  var KW = [
    { id: 'nila', name: 'Nila (indigo)', a: '#24407A', b: '#E3A72F', d: '#C0392B' },
    { id: 'soga', name: 'Soga (brown)', a: '#7A3E1D', b: '#E8B04A', d: '#B23A2E' },
    { id: 'pucuk', name: 'Pucuk (green)', a: '#1F6F63', b: '#E9B949', d: '#D2553F' },
    { id: 'ungu', name: 'Ungu (plum)', a: '#8E2A6B', b: '#F0A93B', d: '#E0457B' }
  ];
  try { var saved = localStorage.getItem('theido_kw'); if (saved) root.setAttribute('data-kw', saved); } catch (e) {}
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var MED = '<svg class="bk-medallion" viewBox="0 0 500 500" aria-hidden="true"><g class="ring-a"><path d="M234.0,45.0 L250.0,8.0 L266.0,45.0Z" class="m-gold"/><circle cx="250.0" cy="28.0" r="2.2" class="m-kain"/><path d="M274.3,45.8 L297.2,12.6 L305.7,52.1Z" class="m-gold"/><circle cx="293.3" cy="32.3" r="2.2" class="m-kain"/><path d="M313.7,54.5 L342.6,26.4 L343.2,66.7Z" class="m-gold"/><circle cx="335.0" cy="44.9" r="2.2" class="m-kain"/><path d="M350.6,70.7 L384.4,48.8 L377.2,88.4Z" class="m-gold"/><circle cx="373.3" cy="65.4" r="2.2" class="m-kain"/><path d="M383.6,93.7 L421.1,78.9 L406.3,116.4Z" class="m-gold"/><circle cx="407.0" cy="93.0" r="2.2" class="m-kain"/><path d="M411.6,122.8 L451.2,115.6 L429.3,149.4Z" class="m-gold"/><circle cx="434.6" cy="126.7" r="2.2" class="m-kain"/><path d="M433.3,156.8 L473.6,157.4 L445.5,186.3Z" class="m-gold"/><circle cx="455.1" cy="165.0" r="2.2" class="m-kain"/><path d="M447.9,194.3 L487.4,202.8 L454.2,225.7Z" class="m-gold"/><circle cx="467.7" cy="206.7" r="2.2" class="m-kain"/><path d="M455.0,234.0 L492.0,250.0 L455.0,266.0Z" class="m-gold"/><circle cx="472.0" cy="250.0" r="2.2" class="m-kain"/><path d="M454.2,274.3 L487.4,297.2 L447.9,305.7Z" class="m-gold"/><circle cx="467.7" cy="293.3" r="2.2" class="m-kain"/><path d="M445.5,313.7 L473.6,342.6 L433.3,343.2Z" class="m-gold"/><circle cx="455.1" cy="335.0" r="2.2" class="m-kain"/><path d="M429.3,350.6 L451.2,384.4 L411.6,377.2Z" class="m-gold"/><circle cx="434.6" cy="373.3" r="2.2" class="m-kain"/><path d="M406.3,383.6 L421.1,421.1 L383.6,406.3Z" class="m-gold"/><circle cx="407.0" cy="407.0" r="2.2" class="m-kain"/><path d="M377.2,411.6 L384.4,451.2 L350.6,429.3Z" class="m-gold"/><circle cx="373.3" cy="434.6" r="2.2" class="m-kain"/><path d="M343.2,433.3 L342.6,473.6 L313.7,445.5Z" class="m-gold"/><circle cx="335.0" cy="455.1" r="2.2" class="m-kain"/><path d="M305.7,447.9 L297.2,487.4 L274.3,454.2Z" class="m-gold"/><circle cx="293.3" cy="467.7" r="2.2" class="m-kain"/><path d="M266.0,455.0 L250.0,492.0 L234.0,455.0Z" class="m-gold"/><circle cx="250.0" cy="472.0" r="2.2" class="m-kain"/><path d="M225.7,454.2 L202.8,487.4 L194.3,447.9Z" class="m-gold"/><circle cx="206.7" cy="467.7" r="2.2" class="m-kain"/><path d="M186.3,445.5 L157.4,473.6 L156.8,433.3Z" class="m-gold"/><circle cx="165.0" cy="455.1" r="2.2" class="m-kain"/><path d="M149.4,429.3 L115.6,451.2 L122.8,411.6Z" class="m-gold"/><circle cx="126.7" cy="434.6" r="2.2" class="m-kain"/><path d="M116.4,406.3 L78.9,421.1 L93.7,383.6Z" class="m-gold"/><circle cx="93.0" cy="407.0" r="2.2" class="m-kain"/><path d="M88.4,377.2 L48.8,384.4 L70.7,350.6Z" class="m-gold"/><circle cx="65.4" cy="373.3" r="2.2" class="m-kain"/><path d="M66.7,343.2 L26.4,342.6 L54.5,313.7Z" class="m-gold"/><circle cx="44.9" cy="335.0" r="2.2" class="m-kain"/><path d="M52.1,305.7 L12.6,297.2 L45.8,274.3Z" class="m-gold"/><circle cx="32.3" cy="293.3" r="2.2" class="m-kain"/><path d="M45.0,266.0 L8.0,250.0 L45.0,234.0Z" class="m-gold"/><circle cx="28.0" cy="250.0" r="2.2" class="m-kain"/><path d="M45.8,225.7 L12.6,202.8 L52.1,194.3Z" class="m-gold"/><circle cx="32.3" cy="206.7" r="2.2" class="m-kain"/><path d="M54.5,186.3 L26.4,157.4 L66.7,156.8Z" class="m-gold"/><circle cx="44.9" cy="165.0" r="2.2" class="m-kain"/><path d="M70.7,149.4 L48.8,115.6 L88.4,122.8Z" class="m-gold"/><circle cx="65.4" cy="126.7" r="2.2" class="m-kain"/><path d="M93.7,116.4 L78.9,78.9 L116.4,93.7Z" class="m-gold"/><circle cx="93.0" cy="93.0" r="2.2" class="m-kain"/><path d="M122.8,88.4 L115.6,48.8 L149.4,70.7Z" class="m-gold"/><circle cx="126.7" cy="65.4" r="2.2" class="m-kain"/><path d="M156.8,66.7 L157.4,26.4 L186.3,54.5Z" class="m-gold"/><circle cx="165.0" cy="44.9" r="2.2" class="m-kain"/><path d="M194.3,52.1 L202.8,12.6 L225.7,45.8Z" class="m-gold"/><circle cx="206.7" cy="32.3" r="2.2" class="m-kain"/><circle cx="250" cy="250" r="203" class="m-line"/></g><g class="ring-dots"><circle cx="250.0" cy="58.0" r="2" class="m-kainf"/><circle cx="266.7" cy="58.7" r="2" class="m-kainf"/><circle cx="283.3" cy="60.9" r="2" class="m-kainf"/><circle cx="299.7" cy="64.5" r="2" class="m-kainf"/><circle cx="315.7" cy="69.6" r="2" class="m-kainf"/><circle cx="331.1" cy="76.0" r="2" class="m-kainf"/><circle cx="346.0" cy="83.7" r="2" class="m-kainf"/><circle cx="360.1" cy="92.7" r="2" class="m-kainf"/><circle cx="373.4" cy="102.9" r="2" class="m-kainf"/><circle cx="385.8" cy="114.2" r="2" class="m-kainf"/><circle cx="397.1" cy="126.6" r="2" class="m-kainf"/><circle cx="407.3" cy="139.9" r="2" class="m-kainf"/><circle cx="416.3" cy="154.0" r="2" class="m-kainf"/><circle cx="424.0" cy="168.9" r="2" class="m-kainf"/><circle cx="430.4" cy="184.3" r="2" class="m-kainf"/><circle cx="435.5" cy="200.3" r="2" class="m-kainf"/><circle cx="439.1" cy="216.7" r="2" class="m-kainf"/><circle cx="441.3" cy="233.3" r="2" class="m-kainf"/><circle cx="442.0" cy="250.0" r="2" class="m-kainf"/><circle cx="441.3" cy="266.7" r="2" class="m-kainf"/><circle cx="439.1" cy="283.3" r="2" class="m-kainf"/><circle cx="435.5" cy="299.7" r="2" class="m-kainf"/><circle cx="430.4" cy="315.7" r="2" class="m-kainf"/><circle cx="424.0" cy="331.1" r="2" class="m-kainf"/><circle cx="416.3" cy="346.0" r="2" class="m-kainf"/><circle cx="407.3" cy="360.1" r="2" class="m-kainf"/><circle cx="397.1" cy="373.4" r="2" class="m-kainf"/><circle cx="385.8" cy="385.8" r="2" class="m-kainf"/><circle cx="373.4" cy="397.1" r="2" class="m-kainf"/><circle cx="360.1" cy="407.3" r="2" class="m-kainf"/><circle cx="346.0" cy="416.3" r="2" class="m-kainf"/><circle cx="331.1" cy="424.0" r="2" class="m-kainf"/><circle cx="315.7" cy="430.4" r="2" class="m-kainf"/><circle cx="299.7" cy="435.5" r="2" class="m-kainf"/><circle cx="283.3" cy="439.1" r="2" class="m-kainf"/><circle cx="266.7" cy="441.3" r="2" class="m-kainf"/><circle cx="250.0" cy="442.0" r="2" class="m-kainf"/><circle cx="233.3" cy="441.3" r="2" class="m-kainf"/><circle cx="216.7" cy="439.1" r="2" class="m-kainf"/><circle cx="200.3" cy="435.5" r="2" class="m-kainf"/><circle cx="184.3" cy="430.4" r="2" class="m-kainf"/><circle cx="168.9" cy="424.0" r="2" class="m-kainf"/><circle cx="154.0" cy="416.3" r="2" class="m-kainf"/><circle cx="139.9" cy="407.3" r="2" class="m-kainf"/><circle cx="126.6" cy="397.1" r="2" class="m-kainf"/><circle cx="114.2" cy="385.8" r="2" class="m-kainf"/><circle cx="102.9" cy="373.4" r="2" class="m-kainf"/><circle cx="92.7" cy="360.1" r="2" class="m-kainf"/><circle cx="83.7" cy="346.0" r="2" class="m-kainf"/><circle cx="76.0" cy="331.1" r="2" class="m-kainf"/><circle cx="69.6" cy="315.7" r="2" class="m-kainf"/><circle cx="64.5" cy="299.7" r="2" class="m-kainf"/><circle cx="60.9" cy="283.3" r="2" class="m-kainf"/><circle cx="58.7" cy="266.7" r="2" class="m-kainf"/><circle cx="58.0" cy="250.0" r="2" class="m-kainf"/><circle cx="58.7" cy="233.3" r="2" class="m-kainf"/><circle cx="60.9" cy="216.7" r="2" class="m-kainf"/><circle cx="64.5" cy="200.3" r="2" class="m-kainf"/><circle cx="69.6" cy="184.3" r="2" class="m-kainf"/><circle cx="76.0" cy="168.9" r="2" class="m-kainf"/><circle cx="83.7" cy="154.0" r="2" class="m-kainf"/><circle cx="92.7" cy="139.9" r="2" class="m-kainf"/><circle cx="102.9" cy="126.6" r="2" class="m-kainf"/><circle cx="114.2" cy="114.2" r="2" class="m-kainf"/><circle cx="126.6" cy="102.9" r="2" class="m-kainf"/><circle cx="139.9" cy="92.7" r="2" class="m-kainf"/><circle cx="154.0" cy="83.7" r="2" class="m-kainf"/><circle cx="168.9" cy="76.0" r="2" class="m-kainf"/><circle cx="184.3" cy="69.6" r="2" class="m-kainf"/><circle cx="200.3" cy="64.5" r="2" class="m-kainf"/><circle cx="216.7" cy="60.9" r="2" class="m-kainf"/><circle cx="233.3" cy="58.7" r="2" class="m-kainf"/></g><g class="ring-b"><path d="M250.0,192.0 C217.0,172.2 195.0,121.6 221.4,90.8 C239.0,75.4 261.0,75.4 278.6,90.8 C305.0,121.6 283.0,172.2 250.0,192.0Z" class="m-red"/><path d="M250.0,178.8 L234.6,104.0 M250.0,178.8 L250.0,104.0 M250.0,178.8 L265.4,104.0" class="m-vein"/><path d="M279.0,199.8 C260.3,166.1 266.6,111.3 304.8,97.8 C327.8,93.3 346.8,104.3 354.4,126.4 C361.8,166.3 317.5,199.1 279.0,199.8Z" class="m-main2"/><path d="M285.6,188.3 L309.7,115.9 M285.6,188.3 L323.0,123.6 M285.6,188.3 L336.3,131.3" class="m-vein"/><path d="M300.2,221.0 C300.9,182.5 333.7,138.2 373.6,145.6 C395.7,153.2 406.7,172.2 402.2,195.2 C388.7,233.4 333.9,239.7 300.2,221.0Z" class="m-red"/><path d="M311.7,214.4 L368.7,163.7 M311.7,214.4 L376.4,177.0 M311.7,214.4 L384.1,190.3" class="m-vein"/><path d="M308.0,250.0 C327.8,217.0 378.4,195.0 409.2,221.4 C424.6,239.0 424.6,261.0 409.2,278.6 C378.4,305.0 327.8,283.0 308.0,250.0Z" class="m-main2"/><path d="M321.2,250.0 L396.0,234.6 M321.2,250.0 L396.0,250.0 M321.2,250.0 L396.0,265.4" class="m-vein"/><path d="M300.2,279.0 C333.9,260.3 388.7,266.6 402.2,304.8 C406.7,327.8 395.7,346.8 373.6,354.4 C333.7,361.8 300.9,317.5 300.2,279.0Z" class="m-red"/><path d="M311.7,285.6 L384.1,309.7 M311.7,285.6 L376.4,323.0 M311.7,285.6 L368.7,336.3" class="m-vein"/><path d="M279.0,300.2 C317.5,300.9 361.8,333.7 354.4,373.6 C346.8,395.7 327.8,406.7 304.8,402.2 C266.6,388.7 260.3,333.9 279.0,300.2Z" class="m-main2"/><path d="M285.6,311.7 L336.3,368.7 M285.6,311.7 L323.0,376.4 M285.6,311.7 L309.7,384.1" class="m-vein"/><path d="M250.0,308.0 C283.0,327.8 305.0,378.4 278.6,409.2 C261.0,424.6 239.0,424.6 221.4,409.2 C195.0,378.4 217.0,327.8 250.0,308.0Z" class="m-red"/><path d="M250.0,321.2 L265.4,396.0 M250.0,321.2 L250.0,396.0 M250.0,321.2 L234.6,396.0" class="m-vein"/><path d="M221.0,300.2 C239.7,333.9 233.4,388.7 195.2,402.2 C172.2,406.7 153.2,395.7 145.6,373.6 C138.2,333.7 182.5,300.9 221.0,300.2Z" class="m-main2"/><path d="M214.4,311.7 L190.3,384.1 M214.4,311.7 L177.0,376.4 M214.4,311.7 L163.7,368.7" class="m-vein"/><path d="M199.8,279.0 C199.1,317.5 166.3,361.8 126.4,354.4 C104.3,346.8 93.3,327.8 97.8,304.8 C111.3,266.6 166.1,260.3 199.8,279.0Z" class="m-red"/><path d="M188.3,285.6 L131.3,336.3 M188.3,285.6 L123.6,323.0 M188.3,285.6 L115.9,309.7" class="m-vein"/><path d="M192.0,250.0 C172.2,283.0 121.6,305.0 90.8,278.6 C75.4,261.0 75.4,239.0 90.8,221.4 C121.6,195.0 172.2,217.0 192.0,250.0Z" class="m-main2"/><path d="M178.8,250.0 L104.0,265.4 M178.8,250.0 L104.0,250.0 M178.8,250.0 L104.0,234.6" class="m-vein"/><path d="M199.8,221.0 C166.1,239.7 111.3,233.4 97.8,195.2 C93.3,172.2 104.3,153.2 126.4,145.6 C166.3,138.2 199.1,182.5 199.8,221.0Z" class="m-red"/><path d="M188.3,214.4 L115.9,190.3 M188.3,214.4 L123.6,177.0 M188.3,214.4 L131.3,163.7" class="m-vein"/><path d="M221.0,199.8 C182.5,199.1 138.2,166.3 145.6,126.4 C153.2,104.3 172.2,93.3 195.2,97.8 C233.4,111.3 239.7,166.1 221.0,199.8Z" class="m-main2"/><path d="M214.4,188.3 L163.7,131.3 M214.4,188.3 L177.0,123.6 M214.4,188.3 L190.3,115.9" class="m-vein"/></g><g class="ring-c"><path d="M270.0,150.0 L269.0,145.4 L267.1,141.3 L264.2,137.8 L260.8,135.2 L256.8,133.5 L252.7,132.8 L248.7,133.0 L244.9,134.2 L241.5,136.2 L238.9,138.9 L236.9,142.0 L235.8,145.4 L235.6,148.9 L236.1,152.2 L237.4,155.2 L239.3,157.8 L241.7,159.7 L244.4,161.0 L247.2,161.6 L250.0,161.5 L252.6,160.8 L254.8,159.5 L256.6,157.8 L257.9,155.8 L258.7,153.6 L258.8,151.4 L258.5,149.3 L257.7,147.5 L256.5,146.0 L255.1,144.9 L253.6,144.2 L252.0,143.9 L250.5,144.0 L249.1,144.5 L248.0,145.3 L247.2,146.2 L246.7,147.2 L246.6,148.3 L246.7,149.2 L247.0,150.0" class="m-swirl"/><path d="M340.7,179.3 L339.7,183.9 L337.8,188.0 L334.9,191.5 L331.5,194.1 L327.6,195.8 L323.4,196.5 L319.4,196.3 L315.6,195.1 L312.3,193.1 L309.6,190.4 L307.6,187.3 L306.5,183.9 L306.3,180.4 L306.8,177.1 L308.1,174.1 L310.0,171.5 L312.4,169.6 L315.1,168.3 L317.9,167.7 L320.7,167.8 L323.3,168.5 L325.5,169.8 L327.4,171.5 L328.6,173.5 L329.4,175.7 L329.6,177.9 L329.2,180.0 L328.4,181.8 L327.3,183.3 L325.8,184.4 L324.3,185.1 L322.7,185.4 L321.2,185.2 L319.8,184.8 L318.7,184.0 L317.9,183.1 L317.5,182.1 L317.3,181.0 L317.4,180.1 L317.7,179.3" class="m-swirl"/><path d="M370.0,250.0 L369.0,245.4 L367.1,241.3 L364.2,237.8 L360.8,235.2 L356.8,233.5 L352.7,232.8 L348.7,233.0 L344.9,234.2 L341.5,236.2 L338.9,238.9 L336.9,242.0 L335.8,245.4 L335.6,248.9 L336.1,252.2 L337.4,255.2 L339.3,257.8 L341.7,259.7 L344.4,261.0 L347.2,261.6 L350.0,261.5 L352.6,260.8 L354.8,259.5 L356.6,257.8 L357.9,255.8 L358.7,253.6 L358.8,251.4 L358.5,249.3 L357.7,247.5 L356.5,246.0 L355.1,244.9 L353.6,244.2 L352.0,243.9 L350.5,244.0 L349.1,244.5 L348.0,245.3 L347.2,246.2 L346.7,247.2 L346.6,248.3 L346.7,249.2 L347.0,250.0" class="m-swirl"/><path d="M340.7,320.7 L339.7,325.3 L337.8,329.4 L334.9,332.9 L331.5,335.5 L327.6,337.2 L323.4,337.9 L319.4,337.7 L315.6,336.5 L312.3,334.5 L309.6,331.8 L307.6,328.7 L306.5,325.3 L306.3,321.8 L306.8,318.5 L308.1,315.5 L310.0,313.0 L312.4,311.0 L315.1,309.7 L317.9,309.1 L320.7,309.2 L323.3,309.9 L325.5,311.2 L327.4,312.9 L328.6,315.0 L329.4,317.1 L329.6,319.3 L329.2,321.4 L328.4,323.2 L327.3,324.7 L325.8,325.8 L324.3,326.5 L322.7,326.8 L321.2,326.7 L319.8,326.2 L318.7,325.4 L317.9,324.5 L317.5,323.5 L317.3,322.5 L317.4,321.5 L317.7,320.7" class="m-swirl"/><path d="M270.0,350.0 L269.0,345.4 L267.1,341.3 L264.2,337.8 L260.8,335.2 L256.8,333.5 L252.7,332.8 L248.7,333.0 L244.9,334.2 L241.5,336.2 L238.9,338.9 L236.9,342.0 L235.8,345.4 L235.6,348.9 L236.1,352.2 L237.4,355.2 L239.3,357.8 L241.7,359.7 L244.4,361.0 L247.2,361.6 L250.0,361.5 L252.6,360.8 L254.8,359.5 L256.6,357.8 L257.9,355.8 L258.7,353.6 L258.8,351.4 L258.5,349.3 L257.7,347.5 L256.5,346.0 L255.1,344.9 L253.6,344.2 L252.0,343.9 L250.5,344.0 L249.1,344.5 L248.0,345.3 L247.2,346.2 L246.7,347.2 L246.6,348.3 L246.7,349.2 L247.0,350.0" class="m-swirl"/><path d="M199.3,320.7 L198.3,325.3 L196.4,329.4 L193.5,332.9 L190.0,335.5 L186.1,337.2 L182.0,337.9 L178.0,337.7 L174.2,336.5 L170.8,334.5 L168.2,331.8 L166.2,328.7 L165.1,325.3 L164.9,321.8 L165.4,318.5 L166.7,315.5 L168.6,313.0 L171.0,311.0 L173.7,309.7 L176.5,309.1 L179.3,309.2 L181.9,309.9 L184.1,311.2 L185.9,312.9 L187.2,315.0 L188.0,317.1 L188.1,319.3 L187.8,321.4 L187.0,323.2 L185.8,324.7 L184.4,325.8 L182.9,326.5 L181.3,326.8 L179.8,326.7 L178.4,326.2 L177.3,325.4 L176.5,324.5 L176.0,323.5 L175.9,322.5 L176.0,321.5 L176.3,320.7" class="m-swirl"/><path d="M170.0,250.0 L169.0,245.4 L167.1,241.3 L164.2,237.8 L160.8,235.2 L156.8,233.5 L152.7,232.8 L148.7,233.0 L144.9,234.2 L141.5,236.2 L138.9,238.9 L136.9,242.0 L135.8,245.4 L135.6,248.9 L136.1,252.2 L137.4,255.2 L139.3,257.8 L141.7,259.7 L144.4,261.0 L147.2,261.6 L150.0,261.5 L152.6,260.8 L154.8,259.5 L156.6,257.8 L157.9,255.8 L158.7,253.6 L158.8,251.4 L158.5,249.3 L157.7,247.5 L156.5,246.0 L155.1,244.9 L153.6,244.2 L152.0,243.9 L150.5,244.0 L149.1,244.5 L148.0,245.3 L147.2,246.2 L146.7,247.2 L146.6,248.3 L146.7,249.2 L147.0,250.0" class="m-swirl"/><path d="M199.3,179.3 L198.3,183.9 L196.4,188.0 L193.5,191.5 L190.0,194.1 L186.1,195.8 L182.0,196.5 L178.0,196.3 L174.2,195.1 L170.8,193.1 L168.2,190.4 L166.2,187.3 L165.1,183.9 L164.9,180.4 L165.4,177.1 L166.7,174.1 L168.6,171.5 L171.0,169.6 L173.7,168.3 L176.5,167.7 L179.3,167.8 L181.9,168.5 L184.1,169.8 L185.9,171.5 L187.2,173.5 L188.0,175.7 L188.1,177.9 L187.8,180.0 L187.0,181.8 L185.8,183.3 L184.4,184.4 L182.9,185.1 L181.3,185.4 L179.8,185.2 L178.4,184.8 L177.3,184.0 L176.5,183.1 L176.0,182.1 L175.9,181.0 L176.0,180.1 L176.3,179.3" class="m-swirl"/><circle cx="250" cy="250" r="128" class="m-line"/></g><g class="ring-d"><path d="M250.0,250.0 C235.4,233.7 232.0,202.6 251.5,190.3 C263.6,184.9 275.5,188.6 282.5,199.9 C291.7,221.0 271.2,244.8 250.0,250.0Z" class="m-gold"/><path d="M252.2,242.8 L256.4,199.6 M252.2,242.8 L264.8,202.2 M252.2,242.8 L273.1,204.8" class="m-vein2"/><path d="M250.0,250.0 C261.0,231.1 289.6,218.2 307.3,232.9 C316.2,242.8 316.3,255.3 307.7,265.4 C290.4,280.7 261.5,268.6 250.0,250.0Z" class="m-gold"/><path d="M257.5,249.9 L299.9,240.5 M257.5,249.9 L300.0,249.3 M257.5,249.9 L300.1,258.0" class="m-vein2"/><path d="M250.0,250.0 C271.4,254.6 292.5,277.8 283.9,299.2 C277.3,310.7 265.4,314.7 253.2,309.7 C233.3,297.9 235.9,266.7 250.0,250.0Z" class="m-gold"/><path d="M252.4,257.1 L274.4,294.5 M252.4,257.1 L266.1,297.3 M252.4,257.1 L257.8,300.2" class="m-vein2"/><path d="M250.0,250.0 C252.2,271.8 236.7,299.0 213.7,297.5 C200.7,294.7 193.2,284.7 194.2,271.4 C199.3,248.9 229.8,241.7 250.0,250.0Z" class="m-gold"/><path d="M244.0,254.5 L215.2,287.0 M244.0,254.5 L210.0,280.0 M244.0,254.5 L204.7,273.0" class="m-vein2"/><path d="M250.0,250.0 C230.0,258.8 199.3,252.5 193.6,230.1 C192.3,216.9 199.5,206.7 212.4,203.6 C235.3,201.4 251.6,228.2 250.0,250.0Z" class="m-gold"/><path d="M243.9,245.7 L204.1,228.3 M243.9,245.7 L209.1,221.2 M243.9,245.7 L214.2,214.0" class="m-vein2"/><path d="M250,250 Q268,220 295.4,213.9" class="m-stamen"/><circle cx="283.3" cy="228.4" r="3.2" class="m-redf"/><circle cx="290.1" cy="223.0" r="3.2" class="m-redf"/><circle cx="296.9" cy="217.6" r="3.2" class="m-redf"/><circle cx="301.4" cy="213.9" r="3.2" class="m-redf"/><circle cx="250" cy="250" r="9" class="m-deepf"/></g></svg>';

  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }

  ready(function () {
    /* scroll progress */
    var bar = document.createElement('div'); bar.className = 'bk-progress'; document.body.appendChild(bar);
    function prog() { var h = document.documentElement.scrollHeight - innerHeight; bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; }
    addEventListener('scroll', prog, { passive: true }); prog();

    /* colourway switcher */
    var cur = root.getAttribute('data-kw') || 'nila';
    var sw = document.createElement('div'); sw.className = 'bk-kw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Batik colour');
    sw.innerHTML = '<span>Batik</span>' + KW.map(function (k) {
      return '<button type="button" data-kw="' + k.id + '" title="' + k.name + '" aria-label="' + k.name + '" aria-pressed="' + (k.id === cur) + '" style="--a:' + k.a + ';--b:' + k.b + ';--d:' + k.d + '"></button>';
    }).join('');
    document.body.appendChild(sw);
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var small = matchMedia('(max-width: 600px)').matches;
      if (small && !sw.classList.contains('open')) { sw.classList.add('open'); return; }
      sw.classList.remove('open');
      var id = b.getAttribute('data-kw');
      if (id === 'nila') root.removeAttribute('data-kw'); else root.setAttribute('data-kw', id);
      try { localStorage.setItem('theido_kw', id); } catch (er) {}
      [].forEach.call(sw.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
      var r = b.getBoundingClientRect(); bloom(r.left + r.width / 2, r.top + r.height / 2, 14);
    });

    /* medallion in the hero and the call to action */
    var hv = document.getElementById('hero-visual');
    if (hv) hv.insertAdjacentHTML('afterbegin', MED);
    var cta = document.querySelector('.cta');
    if (cta) cta.insertAdjacentHTML('afterbegin', MED);

    /* marquee bands under the hero */
    var hero = document.querySelector('.hero');
    if (hero && document.body.getAttribute('data-page') === 'home') {
      var w1 = ['Akad Nikah', 'Sanding', 'Kenduri', 'Pelamin', 'Hantaran', 'Bunga Manggar', 'Merisik', 'Bertunang'];
      var w2 = ['Digital invitations', 'Trusted vendors', 'Wedding inspiration', 'RSVP made easy', 'Money gift QR', 'Plan together'];
      function band(words, alt) {
        var s = words.map(function (w) { return '<span>' + w + '</span><i></i>'; }).join('');
        return '<div class="bk-marquee' + (alt ? ' alt' : '') + '" aria-hidden="true"><div class="bk-track">' + s + s + s + s + '</div></div>';
      }
      hero.insertAdjacentHTML('afterend', band(w1, false) + band(w2, true));
    }

    /* numbered section heads */
    var n = 0;
    [].forEach.call(document.querySelectorAll('main .sec-head'), function (h) { n++; h.setAttribute('data-num', (n < 10 ? '0' : '') + n); });

    /* spotlight that follows the pointer (drifts on its own when idle) */
    [].forEach.call(document.querySelectorAll('.hero,.page-head'), function (el) {
      var tx = 72, ty = 45, x = 72, y = 45, last = 0, t0 = performance.now();
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; last = performance.now();
      });
      if (reduce) return;
      (function loop(now) {
        if (now - last > 2500) { var k = (now - t0) / 4000; tx = 50 + 35 * Math.sin(k); ty = 45 + 25 * Math.sin(k * 1.7); }
        x += (tx - x) * 0.08; y += (ty - y) * 0.08;
        el.style.setProperty('--mx', x.toFixed(2) + '%'); el.style.setProperty('--my', y.toFixed(2) + '%');
        requestAnimationFrame(loop);
      })(performance.now());
    });

    /* medallion parallax */
    if (hv && fine && !reduce) {
      var rings = hv.querySelectorAll('.bk-medallion g');
      hv.addEventListener('pointermove', function (e) {
        var r = hv.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
        [].forEach.call(rings, function (g, i) { g.style.translate = (dx * (i + 1) * 6) + 'px ' + (dy * (i + 1) * 6) + 'px'; });
      });
      hv.addEventListener('pointerleave', function () { [].forEach.call(rings, function (g) { g.style.translate = ''; }); });
    }

    /* drag to scroll the template strip */
    var strip = document.getElementById('home-templates');
    if (strip) {
      var down = false, sx = 0, sl = 0, moved = false;
      strip.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
      addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; if (Math.abs(d) > 4) { moved = true; strip.classList.add('dragging'); } strip.scrollLeft = sl - d; });
      addEventListener('pointerup', function () { down = false; strip.classList.remove('dragging'); });
      strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    }

    /* reveal, tilt and magnetic buttons, also for cards added later */
    var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' }) : null;
    function prep(scope) {
      [].forEach.call(scope.querySelectorAll('.sec-head,.feature,.card,.cat,.state,.cta,.hero-stats div'), function (el) {
        if (el.__bk) return; el.__bk = 1;
        if (io && !el.closest('.modal-box')) {
          var sib = el.parentNode ? [].indexOf.call(el.parentNode.children, el) : 0;
          el.style.setProperty('--i', Math.min(sib, 8)); el.classList.add('bk-rv'); io.observe(el);
        }
        if (fine && !reduce && el.matches('.feature,.card,.cat')) {
          el.addEventListener('pointermove', function (e) {
            var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
            el.style.setProperty('--ry', (px * 8).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 8).toFixed(2) + 'deg');
          });
          el.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
        }
      });
      if (fine && !reduce) [].forEach.call(scope.querySelectorAll('.btn-primary,.btn-gold'), function (b) {
        if (b.__mg) return; b.__mg = 1;
        b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + 'px'; });
        b.addEventListener('pointerleave', function () { b.style.translate = ''; });
      });
    }
    prep(document);
    var main = document.querySelector('main') || document.body, pend = null;
    new MutationObserver(function () { clearTimeout(pend); pend = setTimeout(function () { prep(main); }, 60); }).observe(main, { childList: true, subtree: true });

    /* cursor ring and click bloom */
    function bloom(x, y, count) {
      if (reduce) return;
      var cols = ['var(--k-gold)', 'var(--k-red)', 'var(--k-main2)', 'var(--k-leaf)'];
      for (var i = 0; i < (count || 8); i++) {
        var p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 50;
        p.className = 'bk-petal'; p.style.left = (x - 6) + 'px'; p.style.top = (y - 6) + 'px';
        p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(a) * d).toFixed(0) + 'px');
        p.style.setProperty('--pcol', cols[i % cols.length]);
        document.body.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 850);
      }
    }
    if (fine && !reduce) {
      var c = document.createElement('div'); c.className = 'bk-cursor'; document.body.appendChild(c);
      var cx = -100, cy = -100, mx = -100, my = -100;
      addEventListener('pointermove', function (e) {
        mx = e.clientX; my = e.clientY;
        var hot = e.target.closest && e.target.closest('a,button,.cat,.card,.feature,input,select,textarea,label');
        c.classList.toggle('hot', !!hot);
      }, { passive: true });
      (function mv() { cx += (mx - cx) * .22; cy += (my - cy) * .22; c.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)'; requestAnimationFrame(mv); })();
      addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') bloom(e.clientX, e.clientY, 8); });
      document.addEventListener('mouseleave', function () { mx = my = -100; });
    }
  });
})();
