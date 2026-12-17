const exercisePlans = (() => {
    const number = value => String(value ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/)?.[0] ?? '';
    function sets(weight, reps, count = 1) {
        const times = Number(number(count));
        if (!Number.isInteger(times) || times < 1 || times > 100) throw Error('Проверьте количество подходов');
        return Array.from({length: times}, () => ({
            weight: number(weight), reps: number(reps), type: /\d\s*[сc]/i.test(reps) ? 'static' : 'dynamic'
        }));
    }
    function parseLoad(load) {
        return load.split(/\s*\/\s*|\s+\+\s+/).flatMap(part => {
            if (/резина/i.test(part)) return sets('', 30, 3);
            if (/стат/i.test(part)) return sets(number(load), part);
            const [weight, reps, count] = part.split('*');
            return sets(weight, reps, count);
        });
    }
    function read(rows, group) {
        const result = [];
        let days = [];
        let detailed = false;
        for (const row of rows) {
            const [first, second, third] = row;
            if (/^ТРЕНИРОВКА/i.test(third) && !first) {
                days = [1,3,4,5,6,7,8,9,10].map(col => ({
                    col, legacy: true, title: third + ' · ' + row[col], exercises: []
                }));
                result.push(...days);
                continue;
            }
            if (/^ДЕНЬ \d/.test(first)) {
                detailed = true;
                days = [{title: first.split(':')[0].split(' (')[0], exercises: []}];
                result.push(...days);
                continue;
            }
            if (/^ТРЕНИРОВКА \d/i.test(second)) {
                const columns = first === '№' ? row.map((v,i) => i).filter(i => i >= 5 && row[i]) : [0,2];
                days = columns.map(col => ({
                    col, title: second.split(' (')[0] + ' · ' + row[col],
                    description: second, exercises: []
                }));
                result.push(...days);
                continue;
            }
            if (days[0]?.legacy && third && second) {
                for (const day of days) {
                    const load = row[day.col];
                    day.exercises.push({name:third, plan:load, sets:parseLoad(load)});
                }
                continue;
            }
            if (!second || !first || first === '№') continue;
            for (const day of days) {
                let exercise;
                if (detailed) {
                    const weights = row[5].split('\n');
                    const loads = row[4].split('\n').filter(line => !line.startsWith('или') && /\d+\s*×/.test(line));
                    const series = loads.flatMap((line,i) => {
                        const [, count, reps] = line.match(/(\d+)\s*×\s*(\d+)/);
                        return sets(weights[i]?.split(':').pop(), reps, count);
                    });
                    exercise = {name: third, plan: row.slice(3,10).join(' · '), sets: series};
                } else if (day.col >= 5) {
                    const [weight,reps,count] = row.slice(day.col,day.col+3);
                    const weights = weight.split('/');
                    const values = reps.split('/');
                    exercise = {
                        name: second, plan: weight+' кг · '+reps+' повт. · '+count+' раб. подходов',
                        videoUrl: third.startsWith('https://') ? third : '',
                        sets: weights.flatMap((w,i) => sets(w, values[i] || values[0], i === weights.length-1 ? count : 1))
                    };
                } else {
                    const load = row[day.col];
                    exercise = {name: second, plan: load+' · '+row[3], sets: parseLoad(load),
                        videoUrl: row[4]?.startsWith('https://') ? row[4] : ''};
                }
                day.exercises.push(exercise);
            }
        }
        return result.filter(day => day.exercises.length).map((day,i) => ({
            ...day, group, id: group+'-'+i, difficulty:'Excel', title: group+' · '+day.title
        }));
    }
    return {read};
})();

