const diaryExcel = (() => {
    const headers = ['Дата','Тренировка','Упражнение','Подход','Рука','Вес','Повторы','Секунды','RPE','Выполнено','План','Видео','ID тренировки','ID упражнения','ID подхода','Заметки','Единица','Режим','Описание'];
    const handNames = {left:'Левая',right:'Правая','':'Общий'};
    async function download(workouts, unit) {
        const book = new ExcelJS.Workbook();
        const sheet = book.addWorksheet('Дневник', {views:[{state:'frozen', ySplit:1}]});
        sheet.columns = headers.map((header,i) => ({header, width:[15,36,45,12,14,12,14,14,10,16,50,40,21,21,21,42,12,14,35][i]}));
        sheet.getRow(1).font = {bold:true,color:{argb:'FFC1FB51'}};
        sheet.getRow(1).fill = {type:'pattern',pattern:'solid',fgColor:{argb:'FF191C20'}};
        for (const w of workouts) {
            for (const e of w.exercises.length ? w.exercises : [null]) {
                const series = e?.sets?.length ? e.sets : [null];
                series.forEach((s,i) => {
                    const hold = s?.type === 'static';
                    const row = sheet.addRow([w.date,w.title,e?.name,s ? i+1 : '',handNames[s?.hand || ''],
                        s?.weight,hold ? '' : s?.reps,hold ? s.reps : '',s?.rpe,s?.done ? 'Да' : 'Нет',
                        e?.plan,e?.videoUrl,w.id,e?.id,s?.id,(i === 0 && e === w.exercises[0]) || !e ? new DOMParser().parseFromString(w.notes || '', 'text/html').body.innerText : '',unit,
                        s?.type || 'dynamic', e?.details]);
                    row.alignment = {vertical:'middle',wrapText:true};
                });
            }
        }
        sheet.autoFilter = 'A1:J1';
        const url = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Дневник.xlsx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }

    async function read(file, unit, generateId) {
        const book = new ExcelJS.Workbook();
        await book.xlsx.load(await file.arrayBuffer());
        const sheet = book.getWorksheet('Дневник');
        if (!sheet) {
            const plans = [];
            for (const page of book.worksheets) {
                const rows = [];
                page.eachRow(row => rows.push(Array.from({length:row.cellCount}, (_,i) => {
                    const cell = row.getCell(i+1);
                    return cell.isMerged && cell.master !== cell ? '' : cell.hyperlink || cell.text.trim();
                })));
                if (!rows.some(row => /^ТРЕНИРОВКА \d/i.test(row[1]) || /^ДЕНЬ \d/.test(row[0]))) continue;
                plans.push(...exercisePlans.read(rows, file.name.replace(/\.xlsx$/i,'')));
            }
            if (!plans.length) throw Error('Нужен файл дневника или программы с разбивкой по дням');
            return {plans};
        }
        if (!headers.slice(0,10).every((name,i) => sheet.getCell(1,i+1).text === name)) throw Error('Проверьте заголовки листа «Дневник»');
        const records = new Map();
        sheet.eachRow((row, index) => {
            if (index === 1) return;
            const text = n => row.getCell(n).text.trim();
            const value = row.getCell(1).value;
            const date = value instanceof Date ? value.toISOString().slice(0,10) : text(1);
            if (!date && !text(2) && !text(3)) return;
            const invalid = () => { throw Error('Проверьте строку ' + index); };
            if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date))) invalid();
            if (text(17) && text(17) !== unit) throw Error('Выберите единицу веса ' + text(17) + ' перед импортом');
            const id = text(13) || date + '-' + text(2);
            if (!records.has(id)) records.set(id, {id,date,title:text(2),notes:'',exercises:[]});
            const w = records.get(id);
            if (text(16)) {
                const node = document.createElement('div');
                node.textContent = text(16);
                w.notes = node.innerHTML;
            }
            if (!text(14) && !text(3) && !text(4)) return;
            const exId = text(14) || text(3);
            let e = w.exercises.find(item => item.id === exId);
            if (!e) {
                e = {id:exId,name:text(3),plan:text(11),videoUrl:text(12),details:text(19),sets:[],done:false};
                w.exercises.push(e);
            }
            if (!text(4)) return;
            const hand = Object.keys(handNames).find(key => handNames[key] === (text(5) || 'Общий'));
            if (hand === undefined || (text(7) && text(8))) invalid();
            const numeric = n => {
                if (!text(n)) return '';
                const number = Number(text(n).replace(',','.'));
                if (!Number.isFinite(number)) invalid();
                return number;
            };
            const hold = text(8) || (!text(7) && text(18) === 'static');
            e.sets.push({id:text(15) || generateId(),hand,weight:numeric(6),reps:numeric(hold ? 8 : 7),
                type:hold ? 'static' : 'dynamic',rpe:text(9),done:text(10).toLowerCase() === 'да'});
            e.done = e.sets.every(set => set.done);
        });
        return {records:[...records.values()]};
    }
    return {read,download};
})();
