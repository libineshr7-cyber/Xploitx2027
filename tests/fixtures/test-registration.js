'use strict';

const { createValidPngBuffer } = require('../helpers/testEnv');

function createValidJpegBuffer() {
    // Minimal SOI + APP0 header + EOI (matches FF D8 FF magic-byte verifier, >= 12 bytes)
    return Buffer.from('ffd8ffe000104a46494600010101004800480000ffd9', 'hex');
}

function createCleanPdfBuffer() {
    return Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'utf8');
}

function createSpoofedSvgBuffer() {
    return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>', 'utf8');
}

function createExeHeaderBuffer() {
    return Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
}

module.exports = {
    createValidPngBuffer,
    createValidJpegBuffer,
    createCleanPdfBuffer,
    createSpoofedSvgBuffer,
    createExeHeaderBuffer,
    VALID_SQUAD: {
        teamName: 'XPLOITX QA SQUAD',
        leaderName: 'Karthik Raja',
        leaderAge: '21',
        leaderCollege: 'Prathyusha Engineering College',
        leaderState: 'Tamil Nadu',
        leaderCity: 'Tiruvallur',
        leaderPhone: '9840011223',
        member2Name: 'Divya Bharathi',
        member2Age: '20',
        member2Email: 'qa.member2@xploitx.test',
        member2Phone: '9840011224',
        utrNumber: 'QA4081929901'
    }
};
